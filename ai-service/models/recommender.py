from itertools import combinations
from typing import Any
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from app.db import fetch_all


def _mine_food_combinations(tx_df: pd.DataFrame, item_df: pd.DataFrame, limit: int = 5) -> list[dict[str, Any]]:
    if tx_df.empty:
        return []
    pair_counts: dict[tuple[int, int], int] = {}
    for _, group in tx_df.groupby("order_id"):
        fids = sorted({int(fid) for fid in group["food_item_id"] if int(fid) in item_df.index})
        for a, b in combinations(fids, 2):
            pair_counts[(a, b)] = pair_counts.get((a, b), 0) + 1

    ranked_pairs = sorted(pair_counts.items(), key=lambda kv: kv[1], reverse=True)[:limit]
    combos = []
    for (a, b), count in ranked_pairs:
        pa = float(item_df.loc[a, "price"])
        pb = float(item_df.loc[b, "price"])
        combos.append({
            "primary_item_id": a,
            "primary_name": str(item_df.loc[a, "name"]),
            "paired_item_id": b,
            "paired_name": str(item_df.loc[b, "name"]),
            "co_orders": count,
            "combined_price": round(pa + pb, 2),
            "suggested_combo_price": round((pa + pb) * 0.90, 2),
            "reason": f"Ordered together in {count} completed bill(s)",
        })
    return combos


def recommend_food(customer_id: int | None = None, limit: int = 6, veg_only: bool = False) -> dict[str, Any]:
    limit = max(1, min(int(limit), 20))

    items = fetch_all(
        """
        SELECT f.id AS food_item_id, f.name, c.name AS category, f.price,
               f.is_veg, f.is_available, f.is_bestseller, f.image_url, f.preparation_time_minutes
        FROM food_items f
        JOIN food_categories c ON f.category_id = c.id
        WHERE f.is_available = TRUE
        """
    )
    if not items:
        return {
            "status": "ok",
            "strategy": "empty_menu",
            "recommendations": [],
            "popular_dishes": [],
            "vegetarian_dishes": [],
            "food_combinations": [],
        }

    all_item_df = pd.DataFrame(items).set_index("food_item_id")
    item_df = all_item_df[all_item_df["is_veg"] == 1].copy() if veg_only else all_item_df

    tx_rows = fetch_all(
        """
        SELECT o.id AS order_id, o.customer_id, oi.food_item_id, oi.quantity, oi.line_total
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE o.status = 'COMPLETED'
        """
    )

    if not tx_rows:
        fallback = item_df.reset_index().head(limit)
        return {
            "status": "ok",
            "strategy": "catalog_fallback",
            "customer_id": customer_id,
            "recommendations": [
                {
                    "food_item_id": int(r["food_item_id"]),
                    "name": r["name"],
                    "category": r["category"],
                    "price": float(r["price"]),
                    "is_veg": bool(r["is_veg"]),
                    "is_bestseller": bool(r["is_bestseller"]),
                    "image_url": r["image_url"],
                    "score": 0.5,
                    "reason": "Featured available dish",
                }
                for _, r in fallback.iterrows()
            ],
            "popular_dishes": [],
            "vegetarian_dishes": [],
            "food_combinations": [],
        }

    tx_df = pd.DataFrame(tx_rows)
    tx_df["quantity"] = tx_df["quantity"].astype(float)
    tx_df["line_total"] = tx_df["line_total"].astype(float)

    pop_all = (
        tx_df.groupby("food_item_id")
        .agg(order_count=("order_id", "nunique"), total_qty=("quantity", "sum"), total_rev=("line_total", "sum"))
        .reindex(all_item_df.index, fill_value=0.0)
    )
    pop_all["total_qty"] = pop_all["total_qty"].astype(float)
    pop_all["total_rev"] = pop_all["total_rev"].astype(float)
    max_qty = max(float(pop_all["total_qty"].max()), 1.0)
    max_rev = max(float(pop_all["total_rev"].max()), 1.0)
    pop_all["pop_score"] = (
        0.55 * (pop_all["total_qty"] / max_qty)
        + 0.35 * (pop_all["total_rev"] / max_rev)
        + 0.10 * all_item_df["is_bestseller"].astype(float)
    )

    def _format_pop_list(subset_df: pd.DataFrame, max_items: int) -> list[dict[str, Any]]:
        sub_pop = pop_all.loc[subset_df.index].sort_values(
            by=["total_qty", "pop_score"], ascending=False
        ).head(max_items)
        out = []
        for fid, row in sub_pop.iterrows():
            qty_int = int(row["total_qty"])
            out.append({
                "food_item_id": int(fid),
                "name": str(subset_df.loc[fid, "name"]),
                "category": str(subset_df.loc[fid, "category"]),
                "price": float(subset_df.loc[fid, "price"]),
                "is_veg": bool(subset_df.loc[fid, "is_veg"]),
                "is_bestseller": bool(subset_df.loc[fid, "is_bestseller"]),
                "image_url": subset_df.loc[fid, "image_url"],
                "orders_sold": qty_int,
                "score": round(float(row["pop_score"]), 3),
                "reason": (
                    f"Popular choice with {qty_int} servings sold"
                    if qty_int > 0
                    else "Chef-curated bestseller selection"
                ),
            })
        return out

    popular_dishes = _format_pop_list(all_item_df, 6)
    veg_df = all_item_df[all_item_df["is_veg"] == 1]
    vegetarian_dishes = _format_pop_list(veg_df, 6)
    food_combinations = _mine_food_combinations(tx_df, all_item_df, limit=5)

    # Item-based Collaborative Filtering when customer has order history
    if customer_id is not None and not item_df.empty:
        cust_history = tx_df[tx_df["customer_id"] == customer_id]
        if not cust_history.empty:
            basket = tx_df.pivot_table(
                index="order_id", columns="food_item_id", values="quantity", aggfunc="sum", fill_value=0.0
            )
            for fid in all_item_df.index:
                if fid not in basket.columns:
                    basket[fid] = 0.0
            basket = basket[all_item_df.index]

            sim_matrix = cosine_similarity(basket.T.to_numpy(dtype=float))
            sim_df = pd.DataFrame(sim_matrix, index=all_item_df.index, columns=all_item_df.index)

            cust_counts = cust_history.groupby("food_item_id")["quantity"].sum()
            tried_ids = set(cust_counts.index.tolist())

            scores: dict[int, float] = {}
            reasons: dict[int, str] = {}
            for cand_id in item_df.index:
                best_pair_name = None
                best_pair_sim = -1.0
                cf_score = 0.0
                for liked_id, qty in cust_counts.items():
                    if liked_id in sim_df.index and cand_id != liked_id:
                        s = float(sim_df.loc[cand_id, liked_id])
                        cf_score += s * float(qty)
                        if s > best_pair_sim and liked_id in all_item_df.index:
                            best_pair_sim = s
                            best_pair_name = all_item_df.loc[liked_id, "name"]

                blended = cf_score + 0.25 * float(pop_all.loc[cand_id, "pop_score"])
                if cand_id in tried_ids:
                    blended *= 0.85
                scores[int(cand_id)] = blended
                if best_pair_name and best_pair_sim > 0.05:
                    reasons[int(cand_id)] = f"Item-based match ({best_pair_sim:.0%} co-order similarity with {best_pair_name})"
                else:
                    qty_sold = int(pop_all.loc[cand_id, "total_qty"])
                    reasons[int(cand_id)] = (
                        f"Popular choice ({qty_sold} servings sold)"
                        if qty_sold > 0
                        else "Recommended chef bestseller"
                    )

            ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)[:limit]
            max_s = max((v for _, v in ranked), default=1.0) or 1.0
            return {
                "status": "ok",
                "strategy": "item_based_collaborative_filtering",
                "customer_id": customer_id,
                "recommendations": [
                    {
                        "food_item_id": fid,
                        "name": str(item_df.loc[fid, "name"]),
                        "category": str(item_df.loc[fid, "category"]),
                        "price": float(item_df.loc[fid, "price"]),
                        "is_veg": bool(item_df.loc[fid, "is_veg"]),
                        "is_bestseller": bool(item_df.loc[fid, "is_bestseller"]),
                        "image_url": item_df.loc[fid, "image_url"],
                        "score": round(score / max_s, 3),
                        "reason": reasons[fid],
                    }
                    for fid, score in ranked
                ],
                "popular_dishes": popular_dishes,
                "vegetarian_dishes": vegetarian_dishes,
                "food_combinations": food_combinations,
            }

    # Popularity Fallback
    return {
        "status": "ok",
        "strategy": "popularity_fallback",
        "customer_id": customer_id,
        "recommendations": _format_pop_list(item_df, limit),
        "popular_dishes": popular_dishes,
        "vegetarian_dishes": vegetarian_dishes,
        "food_combinations": food_combinations,
    }
