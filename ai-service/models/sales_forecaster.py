from datetime import date, timedelta
from typing import Any
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from app.db import fetch_all


def _load_daily_sales() -> pd.DataFrame:
    hist_rows = fetch_all(
        """
        SELECT sales_date, completed_orders, net_revenue
        FROM sales_history
        ORDER BY sales_date ASC
        """
    )
    order_rows = fetch_all(
        """
        SELECT DATE(created_at) AS sales_date,
               COUNT(*) AS completed_orders,
               COALESCE(SUM(grand_total), 0) AS net_revenue
        FROM orders
        WHERE status = 'COMPLETED'
        GROUP BY DATE(created_at)
        ORDER BY sales_date ASC
        """
    )

    merged: dict[date, dict[str, float]] = {}
    for r in hist_rows:
        d = r["sales_date"]
        merged[d] = {
            "completed_orders": float(r["completed_orders"]),
            "net_revenue": float(r["net_revenue"]),
        }
    # Live orders overwrite/augment matching dates so today's live sales are always up-to-date
    for r in order_rows:
        d = r["sales_date"]
        merged[d] = {
            "completed_orders": float(r["completed_orders"]),
            "net_revenue": float(r["net_revenue"]),
        }

    if not merged:
        return pd.DataFrame(columns=["sales_date", "completed_orders", "net_revenue"])

    df = pd.DataFrame(
        [
            {"sales_date": pd.to_datetime(d), **vals}
            for d, vals in sorted(merged.items(), key=lambda x: x[0])
        ]
    ).sort_values("sales_date").reset_index(drop=True)
    return df


def _build_features(df: pd.DataFrame) -> np.ndarray:
    dow = df["sales_date"].dt.dayofweek.to_numpy(dtype=float)
    day_idx = df["day_index"].to_numpy(dtype=float)
    dow_sin = np.sin(2.0 * np.pi * dow / 7.0)
    dow_cos = np.cos(2.0 * np.pi * dow / 7.0)
    is_weekend = (dow >= 4).astype(float)  # Fri-Sun dining boost
    rolling_rev = df["rolling_rev"].to_numpy(dtype=float)
    return np.column_stack([day_idx, dow_sin, dow_cos, is_weekend, rolling_rev])


def predict_sales(horizon_days: int = 7) -> dict[str, Any]:
    horizon_days = max(1, min(int(horizon_days), 30))
    df = _load_daily_sales()

    if len(df) == 0:
        return {
            "status": "ok",
            "insufficient_data": True,
            "model_name": "Insufficient Data Baseline",
            "explanation": "No completed sales records found yet. Complete orders to enable AI revenue forecasting.",
            "history": [],
            "predictions": [],
            "metrics": {"data_points": 0, "r2_score": None, "mae": None},
        }

    df["day_index"] = (df["sales_date"] - df["sales_date"].min()).dt.days
    df["rolling_rev"] = df["net_revenue"].rolling(window=7, min_periods=1).mean().shift(1).fillna(df["net_revenue"].iloc[0])

    history_points = [
        {
            "date": row["sales_date"].strftime("%Y-%m-%d"),
            "revenue": round(float(row["net_revenue"]), 2),
            "orders": int(round(float(row["completed_orders"]))),
            "is_prediction": False,
        }
        for _, row in df.tail(30).iterrows()
    ]

    if len(df) < 5:
        avg_rev = float(df["net_revenue"].mean())
        avg_ord = max(1, int(round(df["completed_orders"].mean())))
        last_date = df["sales_date"].max().date()
        preds = []
        for i in range(1, horizon_days + 1):
            d = last_date + timedelta(days=i)
            preds.append({
                "date": d.isoformat(),
                "predicted_revenue": round(avg_rev, 2),
                "lower_bound": round(max(0.0, avg_rev * 0.8), 2),
                "upper_bound": round(avg_rev * 1.2, 2),
                "predicted_orders": avg_ord,
                "is_prediction": True,
            })
        return {
            "status": "ok",
            "insufficient_data": True,
            "model_name": "Moving Baseline Estimator (<5 days history)",
            "explanation": f"Only {len(df)} day(s) of historical data available. Showing baseline average until 5+ days accumulate.",
            "history": history_points,
            "predictions": preds,
            "metrics": {"data_points": len(df), "r2_score": None, "mae": None},
        }

    X = _build_features(df)
    y_rev = df["net_revenue"].to_numpy(dtype=float)
    y_ord = df["completed_orders"].to_numpy(dtype=float)

    rev_model = make_pipeline(StandardScaler(), Ridge(alpha=6.0))
    rev_model.fit(X, y_rev)
    y_hat = np.maximum(0.0, rev_model.predict(X))

    ord_model = make_pipeline(StandardScaler(), Ridge(alpha=6.0))
    ord_model.fit(X, y_ord)

    residuals = y_rev - y_hat
    resid_std = float(np.std(residuals)) if len(residuals) > 2 else float(np.mean(y_rev) * 0.12)
    mae = float(mean_absolute_error(y_rev, y_hat))
    r2 = float(r2_score(y_rev, y_hat)) if np.var(y_rev) > 0 else 0.0

    recent_revs = list(df["net_revenue"].tail(7).astype(float))
    last_date = df["sales_date"].max().date()
    base_date = df["sales_date"].min().date()

    predictions = []
    for step in range(1, horizon_days + 1):
        pred_date = last_date + timedelta(days=step)
        day_idx = (pred_date - base_date).days
        dow = pred_date.weekday()
        rolling_mean = float(np.mean(recent_revs[-7:]))
        feat = np.array([[
            float(day_idx),
            float(np.sin(2.0 * np.pi * dow / 7.0)),
            float(np.cos(2.0 * np.pi * dow / 7.0)),
            1.0 if dow >= 4 else 0.0,
            rolling_mean,
        ]])
        recent_floor = 0.45 * float(np.mean(y_rev[-7:])) if len(y_rev) >= 7 else 0.0
        pred_rev = max(recent_floor, float(rev_model.predict(feat)[0]))
        pred_ord = max(1, int(round(float(ord_model.predict(feat)[0]))))
        recent_revs.append(pred_rev)
        margin = 1.28 * resid_std
        predictions.append({
            "date": pred_date.isoformat(),
            "predicted_revenue": round(pred_rev, 2),
            "lower_bound": round(max(0.0, pred_rev - margin), 2),
            "upper_bound": round(pred_rev + margin, 2),
            "predicted_orders": pred_ord,
            "is_prediction": True,
        })

    # Trend explanation from actual historical data
    weekend_mask = df["sales_date"].dt.dayofweek >= 4
    wknd_avg = float(df.loc[weekend_mask, "net_revenue"].mean()) if weekend_mask.any() else float(df["net_revenue"].mean())
    wkdy_avg = float(df.loc[~weekend_mask, "net_revenue"].mean()) if (~weekend_mask).any() else float(df["net_revenue"].mean())
    lift_pct = ((wknd_avg - wkdy_avg) / wkdy_avg * 100.0) if wkdy_avg > 0 else 0.0

    last7 = float(df.tail(7)["net_revenue"].mean())
    prev7 = float(df.iloc[-14:-7]["net_revenue"].mean()) if len(df) >= 14 else last7
    growth_pct = ((last7 - prev7) / prev7 * 100.0) if prev7 > 0 else 0.0

    direction = "upward" if growth_pct >= 1.5 else ("softening" if growth_pct <= -1.5 else "steady")
    explanation = (
        f"Revenue trend is {direction} ({growth_pct:+.1f}% vs prior 7-day window) across {len(df)} historical days. "
        f"Weekend service averages {lift_pct:+.1f}% compared to weekdays. "
        f"Forecasted {horizon_days}-day total revenue: ₹{sum(p['predicted_revenue'] for p in predictions):,.2f}."
    )

    return {
        "status": "ok",
        "insufficient_data": False,
        "model_name": "Scikit-learn Ridge Time-Series Forecaster (Cyclical + Rolling Features)",
        "explanation": explanation,
        "history": history_points,
        "predictions": predictions,
        "metrics": {
            "data_points": int(len(df)),
            "r2_score": round(r2, 3),
            "mae": round(mae, 2),
            "projected_total_revenue": round(sum(p["predicted_revenue"] for p in predictions), 2),
            "weekend_lift_percent": round(lift_pct, 1),
            "recent_growth_percent": round(growth_pct, 1),
        },
    }
