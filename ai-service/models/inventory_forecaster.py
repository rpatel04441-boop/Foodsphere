from datetime import date, timedelta
from typing import Any
import pandas as pd
from app.db import fetch_all


def predict_inventory(horizon_days: int = 7) -> dict[str, Any]:
    horizon_days = max(1, min(int(horizon_days), 30))

    ingredients = fetch_all(
        """
        SELECT i.id, i.name, i.unit, i.current_stock, i.minimum_stock_level, i.unit_cost,
               s.name AS supplier_name
        FROM ingredients i
        LEFT JOIN suppliers s ON i.supplier_id = s.id
        ORDER BY i.name ASC
        """
    )
    if not ingredients:
        return {"status": "ok", "horizon_days": horizon_days, "predictions": [], "summary": {}}

    tx_rows = fetch_all(
        """
        SELECT ingredient_id, ABS(quantity_change) AS consumed, DATE(created_at) AS tx_date
        FROM inventory_transactions
        WHERE transaction_type = 'CONSUMPTION'
          AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        """
    )

    recipe_rows = fetch_all(
        """
        SELECT r.ingredient_id, SUM(r.quantity_required * oi.quantity) AS recipe_consumed,
               COUNT(DISTINCT DATE(o.created_at)) AS active_days
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        JOIN recipes r ON oi.food_item_id = r.food_item_id
        WHERE o.status = 'COMPLETED'
          AND o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY r.ingredient_id
        """
    )

    tx_df = pd.DataFrame(tx_rows) if tx_rows else pd.DataFrame(columns=["ingredient_id", "consumed", "tx_date"])
    recipe_map = {int(r["ingredient_id"]): float(r["recipe_consumed"]) for r in recipe_rows}

    window_days = 14.0
    predictions = []
    critical_count = 0
    high_count = 0
    total_restock_cost = 0.0

    for ing in ingredients:
        iid = int(ing["id"])
        curr = float(ing["current_stock"])
        min_lvl = float(ing["minimum_stock_level"])
        unit_cost = float(ing["unit_cost"])

        # Combine observed transaction consumption and recipe consumption signal cleanly
        tx_sub = tx_df[tx_df["ingredient_id"] == iid] if not tx_df.empty else pd.DataFrame()
        if not tx_sub.empty:
            total_tx = float(tx_sub["consumed"].astype(float).sum())
            span = max(float((pd.to_datetime(tx_sub["tx_date"]).max() - pd.to_datetime(tx_sub["tx_date"]).min()).days + 1), 7.0)
            avg_daily_tx = total_tx / span
        else:
            avg_daily_tx = 0.0

        avg_daily_recipe = recipe_map.get(iid, 0.0) / window_days
        avg_daily = max(avg_daily_tx, avg_daily_recipe)

        predicted_usage = avg_daily * horizon_days
        days_remaining = (curr / avg_daily) if avg_daily > 0.0001 else 999.0

        if curr <= min_lvl or days_remaining <= 2.5:
            risk = "CRITICAL"
            critical_count += 1
        elif days_remaining <= 5.0:
            risk = "HIGH"
            high_count += 1
        elif days_remaining <= 10.0:
            risk = "MEDIUM"
        else:
            risk = "SAFE"

        # Target 10 days of usage + safety minimum stock
        target_stock = max(min_lvl * 1.5, avg_daily * 10.0 + min_lvl)
        restock_qty = max(0.0, round(target_stock - curr, 2))
        restock_cost = round(restock_qty * unit_cost, 2)
        if risk in ("CRITICAL", "HIGH", "MEDIUM"):
            total_restock_cost += restock_cost

        stockout_date = (
            (date.today() + timedelta(days=int(round(days_remaining)))).isoformat()
            if days_remaining < 90
            else None
        )

        predictions.append({
            "ingredient_id": iid,
            "name": ing["name"],
            "unit": ing["unit"],
            "supplier_name": ing["supplier_name"] or "Unassigned",
            "current_stock": round(curr, 3),
            "minimum_stock_level": round(min_lvl, 3),
            "avg_daily_consumption": round(avg_daily, 3),
            "predicted_usage_horizon": round(predicted_usage, 3),
            "estimated_days_remaining": round(min(days_remaining, 999.0), 1),
            "predicted_stockout_date": stockout_date,
            "shortage_risk": risk,
            "recommended_restock_qty": restock_qty if risk != "SAFE" else 0.0,
            "estimated_restock_cost": restock_cost if risk != "SAFE" else 0.0,
        })

    risk_order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "SAFE": 3}
    predictions.sort(key=lambda x: (risk_order[x["shortage_risk"]], x["estimated_days_remaining"]))

    return {
        "status": "ok",
        "horizon_days": horizon_days,
        "model_name": "Consumption Velocity & Depletion Estimator",
        "summary": {
            "total_ingredients": len(predictions),
            "critical_shortages": critical_count,
            "high_risk": high_count,
            "estimated_total_restock_cost": round(total_restock_cost, 2),
        },
        "predictions": predictions,
    }
