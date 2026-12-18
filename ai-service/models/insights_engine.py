from itertools import combinations
from typing import Any
from app.db import fetch_all, fetch_one


def generate_business_insights() -> dict[str, Any]:
    item_sales = fetch_all(
        """
        SELECT f.id, f.name, c.name AS category, f.price, f.is_veg, f.is_bestseller,
               COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN oi.quantity ELSE 0 END), 0) AS qty_sold,
               COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN oi.line_total ELSE 0 END), 0) AS revenue
        FROM food_items f
        JOIN food_categories c ON f.category_id = c.id
        LEFT JOIN order_items oi ON oi.food_item_id = f.id
        LEFT JOIN orders o ON oi.order_id = o.id
        WHERE f.is_available = TRUE
        GROUP BY f.id, f.name, c.name, f.price, f.is_veg, f.is_bestseller
        ORDER BY qty_sold DESC, revenue DESC
        """
    )

    best_selling = [
        {
            "id": int(r["id"]),
            "name": r["name"],
            "category": r["category"],
            "is_veg": bool(r["is_veg"]),
            "quantity_sold": int(r["qty_sold"]),
            "revenue": round(float(r["revenue"]), 2),
        }
        for r in item_sales[:6]
    ]

    slow_moving = [
        {
            "id": int(r["id"]),
            "name": r["name"],
            "category": r["category"],
            "price": float(r["price"]),
            "quantity_sold": int(r["qty_sold"]),
            "revenue": round(float(r["revenue"]), 2),
        }
        for r in sorted(item_sales, key=lambda x: (int(x["qty_sold"]), float(x["revenue"]), x["name"]))[:8]
    ]

    cat_rows = fetch_all(
        """
        SELECT c.name AS category,
               COUNT(DISTINCT f.id) AS catalog_items_count,
               COALESCE(ROUND(AVG(f.price), 2), 0) AS avg_item_price,
               COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN oi.quantity ELSE 0 END), 0) AS items_sold,
               COALESCE(SUM(CASE WHEN o.status = 'COMPLETED' THEN oi.line_total ELSE 0 END), 0) AS revenue
        FROM food_categories c
        LEFT JOIN food_items f ON f.category_id = c.id
        LEFT JOIN order_items oi ON oi.food_item_id = f.id
        LEFT JOIN orders o ON oi.order_id = o.id
        GROUP BY c.id, c.name
        ORDER BY revenue DESC, items_sold DESC, catalog_items_count DESC
        """
    )
    total_cat_rev = sum(float(r["revenue"]) for r in cat_rows) or 1.0
    categories = [
        {
            "category": r["category"],
            "catalog_items_count": int(r["catalog_items_count"]),
            "avg_item_price": round(float(r["avg_item_price"]), 2),
            "items_sold": int(r["items_sold"]),
            "revenue": round(float(r["revenue"]), 2),
            "revenue_share_percent": round(float(r["revenue"]) / total_cat_rev * 100.0, 1),
        }
        for r in cat_rows
    ]

    # Mine Food Combinations from completed multi-item orders
    order_item_rows = fetch_all(
        """
        SELECT oi.order_id, f.id AS food_id, f.name, f.price
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        JOIN food_items f ON oi.food_item_id = f.id
        WHERE o.status = 'COMPLETED'
        """
    )
    orders_map: dict[int, list[tuple[int, str, float]]] = {}
    for row in order_item_rows:
        orders_map.setdefault(int(row["order_id"]), []).append(
            (int(row["food_id"]), str(row["name"]), float(row["price"]))
        )
    pair_counts: dict[tuple[str, str], dict[str, Any]] = {}
    for _, items in orders_map.items():
        unique_items = sorted({it[0]: it for it in items}.values(), key=lambda x: x[0])
        for a, b in combinations(unique_items, 2):
            key = (a[1], b[1])
            if key not in pair_counts:
                pair_counts[key] = {
                    "item_a": a[1],
                    "item_b": b[1],
                    "co_orders": 0,
                    "combo_price": round((a[2] + b[2]) * 0.90, 2),
                }
            pair_counts[key]["co_orders"] += 1

    food_combinations = sorted(pair_counts.values(), key=lambda x: x["co_orders"], reverse=True)[:5]

    hour_rows = fetch_all(
        """
        SELECT HOUR(created_at) AS hr, COUNT(*) AS order_count, COALESCE(SUM(grand_total), 0) AS revenue
        FROM orders
        WHERE status = 'COMPLETED'
        GROUP BY HOUR(created_at)
        ORDER BY hr ASC
        """
    )
    hour_map = {int(r["hr"]): {"orders": int(r["order_count"]), "revenue": float(r["revenue"])} for r in hour_rows}
    hourly_distribution = [
        {
            "hour": f"{h:02d}:00",
            "orders": hour_map.get(h, {}).get("orders", 0),
            "revenue": round(hour_map.get(h, {}).get("revenue", 0.0), 2),
        }
        for h in range(9, 24)
    ]
    peak_hour_obj = max(hourly_distribution, key=lambda x: (x["orders"], x["revenue"]), default={"hour": "19:00", "orders": 0})

    growth_row = fetch_one(
        """
        SELECT
            COALESCE(SUM(CASE WHEN created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) THEN grand_total ELSE 0 END), 0) AS curr_7d,
            COALESCE(SUM(CASE WHEN created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
                               AND created_at < DATE_SUB(CURDATE(), INTERVAL 6 DAY) THEN grand_total ELSE 0 END), 0) AS prev_7d,
            COALESCE(SUM(CASE WHEN created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY) THEN grand_total ELSE 0 END), 0) AS curr_30d
        FROM orders
        WHERE status = 'COMPLETED'
        """
    ) or {"curr_7d": 0, "prev_7d": 0, "curr_30d": 0}

    curr_7d = float(growth_row["curr_7d"])
    prev_7d = float(growth_row["prev_7d"])
    weekly_growth_pct = ((curr_7d - prev_7d) / prev_7d * 100.0) if prev_7d > 0 else 0.0

    promotions = []
    if best_selling and slow_moving:
        top_dish = best_selling[0]
        slow_dish = slow_moving[0]
        promotions.append({
            "title": f"Combo Pairing: {top_dish['name']} + {slow_dish['name']}",
            "type": "Cross-Sell Bundle",
            "impact": "High",
            "description": f"Pair top-selling '{top_dish['name']}' ({top_dish['quantity_sold']} sold) with slow-moving '{slow_dish['name']}' ({slow_dish['quantity_sold']} sold) at a 10% combo discount.",
        })
    if categories:
        top_cat = categories[0]
        promotions.append({
            "title": f"{top_cat['category']} Prime Showcase",
            "type": "Category Upsell",
            "impact": "Medium",
            "description": f"{top_cat['category']} leads revenue ({top_cat['revenue_share_percent']}% share across {top_cat['catalog_items_count']} items). Feature chef specials & drink add-ons during {peak_hour_obj['hour']} peak dining.",
        })
    if food_combinations:
        top_combo = food_combinations[0]
        promotions.append({
            "title": f"Signature Combo: {top_combo['item_a']} & {top_combo['item_b']}",
            "type": "Frequent Pairing",
            "impact": "High",
            "description": f"Ordered together {top_combo['co_orders']} times. Offer as a pre-bundled ₹{top_combo['combo_price']:,.2f} POS quick-combo.",
        })

    return {
        "status": "ok",
        "data_type": "historical_fact_and_insights",
        "best_selling_dishes": best_selling,
        "highest_revenue_categories": categories,
        "slow_moving_items": slow_moving,
        "food_combinations": food_combinations,
        "peak_ordering_times": {
            "peak_hour": peak_hour_obj["hour"],
            "peak_hour_orders": peak_hour_obj["orders"],
            "hourly_distribution": hourly_distribution,
        },
        "sales_growth": {
            "current_7_days_revenue": round(curr_7d, 2),
            "previous_7_days_revenue": round(prev_7d, 2),
            "weekly_growth_percent": round(weekly_growth_pct, 1),
            "last_30_days_revenue": round(float(growth_row["curr_30d"]), 2),
        },
        "recommended_promotions": promotions,
    }
