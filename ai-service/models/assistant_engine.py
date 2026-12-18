import re
from typing import Any
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.db import fetch_all, fetch_one
from models.insights_engine import generate_business_insights
from models.recommender import recommend_food
from models.sales_forecaster import predict_sales

INTENT_EXAMPLES: dict[str, list[str]] = {
    "today_sales": [
        "what are today's total sales",
        "how much revenue did we make today",
        "today revenue sales total",
    ],
    "top_selling_food": [
        "which food item sells the most",
        "what is the best selling dish",
        "top popular food menu item",
    ],
    "low_stock_ingredients": [
        "which ingredients are running low",
        "low inventory stock alerts",
        "what items need restocking urgently",
    ],
    "today_orders_completed": [
        "how many orders were completed today",
        "today completed orders count",
        "number of orders finished today",
    ],
    "last_month_revenue": [
        "what was last month's revenue",
        "previous month sales total",
        "how much did we earn last month",
    ],
    "top_revenue_category": [
        "which category generates the most revenue",
        "highest earning food category",
        "best selling categories",
    ],
    "category_sales_analysis": [
        "analyze sales by food category",
        "category wise sales breakdown and items",
        "sales analysis across all menu categories",
    ],
    "recommend_veg_dishes": [
        "recommend vegetarian dishes",
        "best veg food recommendations",
        "popular vegetarian items on the menu",
    ],
    "recommend_popular_dishes": [
        "recommend popular dishes",
        "suggest best dishes to order",
        "what dishes should we recommend to guests",
    ],
    "customer_order_recommendations": [
        "recommend dishes based on previous orders",
        "personalized food recommendations for customer",
        "what would repeat customers like to order",
    ],
    "food_combinations": [
        "suggest food combinations",
        "what dishes pair well together",
        "best meal combos from order history",
    ],
    "sales_prediction_summary": [
        "what is the predicted sales for next week",
        "forecast revenue next 7 days",
        "ai sales prediction outlook",
    ],
    "table_availability": [
        "how many tables are available right now",
        "table occupancy status available occupied reserved",
    ],
    "payment_methods_summary": [
        "payment breakdown upi cash card",
        "how much paid via upi vs card",
    ],
    "slow_moving_items": [
        "which items are slow moving",
        "lowest selling food dishes",
        "identify slow moving products",
    ],
}

SUGGESTED_QUESTIONS = [
    "What are today's total sales?",
    "Which food item sells the most?",
    "Recommend popular vegetarian dishes",
    "Suggest food combinations from order history",
    "Analyze sales by food category",
    "Identify slow-moving products",
    "Which ingredients are running low?",
    "How many orders were completed today?",
    "What was last month's revenue?",
]

_CORPUS: list[str] = []
_CORPUS_INTENTS: list[str] = []
for _intent, _phrases in INTENT_EXAMPLES.items():
    for _p in _phrases:
        _CORPUS.append(_p)
        _CORPUS_INTENTS.append(_intent)

_VECTORIZER = TfidfVectorizer(ngram_range=(1, 2), lowercase=True)
_MATRIX = _VECTORIZER.fit_transform(_CORPUS)


def _classify_intent(question: str) -> tuple[str, float]:
    q_lower = question.lower().strip()

    keyword_rules = [
        (("today", "order"), "today_orders_completed"),
        (("order", "completed", "today"), "today_orders_completed"),
        (("today", "sale"), "today_sales"),
        (("today", "revenue"), "today_sales"),
        (("last month",), "last_month_revenue"),
        (("previous month",), "last_month_revenue"),
        (("low", "ingredient"), "low_stock_ingredients"),
        (("running low",), "low_stock_ingredients"),
        (("restock",), "low_stock_ingredients"),
        (("previous order",), "customer_order_recommendations"),
        (("customer", "recommend"), "customer_order_recommendations"),
        (("vegetarian",), "recommend_veg_dishes"),
        (("veg ", "dish"), "recommend_veg_dishes"),
        (("combination",), "food_combinations"),
        (("combo",), "food_combinations"),
        (("pair",), "food_combinations"),
        (("analyze", "category"), "category_sales_analysis"),
        (("sales", "by", "category"), "category_sales_analysis"),
        (("category", "revenue"), "top_revenue_category"),
        (("category", "most"), "top_revenue_category"),
        (("best-selling categor",), "top_revenue_category"),
        (("best selling categor",), "top_revenue_category"),
        (("popular dish",), "recommend_popular_dishes"),
        (("recommend", "dish"), "recommend_popular_dishes"),
        (("sell", "most"), "top_selling_food"),
        (("best selling",), "top_selling_food"),
        (("predict",), "sales_prediction_summary"),
        (("forecast",), "sales_prediction_summary"),
        (("table",), "table_availability"),
        (("upi",), "payment_methods_summary"),
        (("payment",), "payment_methods_summary"),
        (("slow",), "slow_moving_items"),
    ]
    for tokens, intent in keyword_rules:
        if all(t in q_lower for t in tokens):
            return intent, 0.95

    q_vec = _VECTORIZER.transform([q_lower])
    sims = cosine_similarity(q_vec, _MATRIX)[0]
    best_idx = int(sims.argmax())
    best_score = float(sims[best_idx])
    if best_score < 0.16:
        return "unknown", best_score
    return _CORPUS_INTENTS[best_idx], round(best_score, 3)


def answer_question(question: str) -> dict[str, Any]:
    """
    Answers manager questions strictly using predefined, parameterized read-only SQL queries.
    Never constructs or executes arbitrary AI-generated SQL.
    """
    intent, confidence = _classify_intent(question)

    if intent == "today_sales":
        row = fetch_one(
            """
            SELECT COUNT(*) AS completed_orders,
                   COALESCE(SUM(grand_total), 0) AS total_sales,
                   COALESCE(AVG(grand_total), 0) AS avg_bill
            FROM orders
            WHERE status = 'COMPLETED' AND DATE(created_at) = CURDATE()
            """
        ) or {"completed_orders": 0, "total_sales": 0, "avg_bill": 0}
        total = float(row["total_sales"])
        cnt = int(row["completed_orders"])
        avg_bill = float(row["avg_bill"])
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"Today's total completed sales stand at ₹{total:,.2f} across {cnt} completed order(s), with an average bill value of ₹{avg_bill:,.2f}.",
            "data": {"today_sales": round(total, 2), "completed_orders": cnt, "average_order_value": round(avg_bill, 2)},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "today_orders_completed":
        row = fetch_one(
            """
            SELECT
                SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_today,
                SUM(CASE WHEN status IN ('PENDING','CONFIRMED','PREPARING','READY','SERVED') THEN 1 ELSE 0 END) AS active_today
            FROM orders
            WHERE DATE(created_at) = CURDATE()
            """
        ) or {"completed_today": 0, "active_today": 0}
        comp = int(row["completed_today"] or 0)
        act = int(row["active_today"] or 0)
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"{comp} order(s) have been completed today, and {act} active order(s) are currently in progress.",
            "data": {"completed_today": comp, "active_today": act},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "top_selling_food":
        rows = fetch_all(
            """
            SELECT oi.item_name, c.name AS category, SUM(oi.quantity) AS total_qty, SUM(oi.line_total) AS total_rev
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            JOIN food_items f ON oi.food_item_id = f.id
            JOIN food_categories c ON f.category_id = c.id
            WHERE o.status = 'COMPLETED'
            GROUP BY oi.food_item_id, oi.item_name, c.name
            ORDER BY total_qty DESC, total_rev DESC
            LIMIT 6
            """
        )
        if not rows:
            return {
                "status": "ok",
                "intent": intent,
                "confidence": confidence,
                "data_type": "historical_fact",
                "answer": "No completed food orders have been recorded yet.",
                "data": {"top_items": []},
                "suggested_questions": SUGGESTED_QUESTIONS,
            }
        top = rows[0]
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"The best-selling dish is '{top['item_name']}' ({top['category']}) with {int(top['total_qty'])} units sold generating ₹{float(top['total_rev']):,.2f}.",
            "data": {
                "top_items": [
                    {"name": r["item_name"], "category": r["category"], "quantity": int(r["total_qty"]), "revenue": round(float(r["total_rev"]), 2)}
                    for r in rows
                ]
            },
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "recommend_veg_dishes":
        rec = recommend_food(limit=6, veg_only=True)
        veg_list = rec.get("vegetarian_dishes", []) or rec.get("recommendations", [])
        top_names = ", ".join(f"{d['name']} (₹{d['price']:.0f})" for d in veg_list[:4])
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "ai_recommendation",
            "answer": f"Top AI-recommended vegetarian dishes from actual order demand & menu bestsellers: {top_names}.",
            "data": {
                "vegetarian_dishes": [
                    {"name": d["name"], "category": d["category"], "price": d["price"], "reason": d["reason"]}
                    for d in veg_list[:6]
                ]
            },
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "recommend_popular_dishes":
        rec = recommend_food(limit=6, veg_only=False)
        pop_list = rec.get("popular_dishes", []) or rec.get("recommendations", [])
        top_names = ", ".join(f"{d['name']} (₹{d['price']:.0f})" for d in pop_list[:4])
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "ai_recommendation",
            "answer": f"Most popular dishes recommended across FoodSphere orders: {top_names}.",
            "data": {
                "popular_dishes": [
                    {"name": d["name"], "category": d["category"], "price": d["price"], "reason": d["reason"]}
                    for d in pop_list[:6]
                ]
            },
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "customer_order_recommendations":
        match = re.search(r"\b(\d+)\b", question)
        cust_id = int(match.group(1)) if match else 1
        cust_row = fetch_one("SELECT id, full_name FROM customers WHERE id = %s", (cust_id,))
        if not cust_row:
            cust_row = fetch_one("SELECT id, full_name FROM customers ORDER BY total_orders DESC LIMIT 1")
            cust_id = int(cust_row["id"]) if cust_row else None
        rec = recommend_food(customer_id=cust_id, limit=5)
        recs = rec.get("recommendations", [])
        cust_name = cust_row["full_name"] if cust_row else "Guest"
        names = ", ".join(d["name"] for d in recs[:3])
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "ai_recommendation",
            "answer": f"Based on previous orders for {cust_name} ({rec['strategy'].replace('_', ' ')}), top dish recommendations are: {names}.",
            "data": {
                "recommendations": [
                    {"name": d["name"], "category": d["category"], "price": d["price"], "reason": d["reason"]}
                    for d in recs
                ]
            },
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "food_combinations":
        insights = generate_business_insights()
        combos = insights.get("food_combinations", [])
        if not combos:
            return {
                "status": "ok",
                "intent": intent,
                "confidence": confidence,
                "data_type": "ai_recommendation",
                "answer": "Complete more multi-item orders to mine frequent dish combinations.",
                "data": {"combinations": []},
                "suggested_questions": SUGGESTED_QUESTIONS,
            }
        top = combos[0]
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "ai_recommendation",
            "answer": f"Top data-backed food combination is '{top['item_a']} + {top['item_b']}' (ordered together {top['co_orders']} times; suggested 10%-off combo price ₹{top['combo_price']:,.2f}).",
            "data": {"combinations": combos},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "low_stock_ingredients":
        rows = fetch_all(
            """
            SELECT i.name, i.unit, i.current_stock, i.minimum_stock_level, s.name AS supplier_name
            FROM ingredients i
            LEFT JOIN suppliers s ON i.supplier_id = s.id
            WHERE i.current_stock <= i.minimum_stock_level
            ORDER BY (i.current_stock - i.minimum_stock_level) ASC
            """
        )
        if not rows:
            return {
                "status": "ok",
                "intent": intent,
                "confidence": confidence,
                "data_type": "historical_fact",
                "answer": "All ingredients are currently above their minimum stock threshold.",
                "data": {"low_stock_items": []},
                "suggested_questions": SUGGESTED_QUESTIONS,
            }
        names = ", ".join(f"{r['name']} ({float(r['current_stock']):.2f} {r['unit']})" for r in rows)
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"{len(rows)} ingredient(s) are running low: {names}.",
            "data": {
                "low_stock_items": [
                    {
                        "name": r["name"],
                        "unit": r["unit"],
                        "current_stock": float(r["current_stock"]),
                        "minimum_stock_level": float(r["minimum_stock_level"]),
                        "supplier": r["supplier_name"] or "Unassigned",
                    }
                    for r in rows
                ]
            },
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "last_month_revenue":
        row = fetch_one(
            """
            SELECT
                COALESCE(SUM(net_revenue), 0) AS hist_revenue,
                COALESCE(SUM(completed_orders), 0) AS hist_orders
            FROM sales_history
            WHERE YEAR(sales_date) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
              AND MONTH(sales_date) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
            """
        ) or {"hist_revenue": 0, "hist_orders": 0}
        rev = float(row["hist_revenue"])
        orders_cnt = int(row["hist_orders"])
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"Last month's recorded revenue was ₹{rev:,.2f} across {orders_cnt} completed orders.",
            "data": {"last_month_revenue": round(rev, 2), "completed_orders": orders_cnt},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent in ("top_revenue_category", "category_sales_analysis"):
        insights = generate_business_insights()
        cats = insights.get("highest_revenue_categories", [])
        if not cats:
            return {
                "status": "ok",
                "intent": intent,
                "confidence": confidence,
                "data_type": "historical_fact",
                "answer": "No completed category sales data is available yet.",
                "data": {"categories": []},
                "suggested_questions": SUGGESTED_QUESTIONS,
            }
        top = cats[0]
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"'{top['category']}' is the highest-earning category with ₹{top['revenue']:,.2f} ({top['revenue_share_percent']}% revenue share, {top['items_sold']} units sold across {top['catalog_items_count']} menu dishes).",
            "data": {"categories": cats},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "sales_prediction_summary":
        forecast = predict_sales(7)
        proj = forecast.get("metrics", {}).get("projected_total_revenue", 0.0)
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "ai_prediction",
            "answer": f"[AI Prediction] {forecast['explanation']}",
            "data": {"projected_7d_revenue": proj, "predictions": forecast["predictions"]},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "table_availability":
        rows = fetch_all("SELECT status, COUNT(*) AS cnt FROM restaurant_tables GROUP BY status")
        counts = {r["status"]: int(r["cnt"]) for r in rows}
        avail = counts.get("AVAILABLE", 0)
        occ = counts.get("OCCUPIED", 0)
        res = counts.get("RESERVED", 0)
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"Floor status right now: {avail} Available, {occ} Occupied, and {res} Reserved table(s).",
            "data": {"available": avail, "occupied": occ, "reserved": res},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "payment_methods_summary":
        rows = fetch_all(
            """
            SELECT payment_method, COUNT(*) AS cnt, COALESCE(SUM(amount_paid), 0) AS total
            FROM payments
            WHERE payment_status = 'PAID'
            GROUP BY payment_method
            ORDER BY total DESC
            """
        )
        summary = ", ".join(f"{r['payment_method']}: ₹{float(r['total']):,.2f} ({int(r['cnt'])})" for r in rows) or "No payments yet"
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"Payment collection breakdown: {summary}.",
            "data": {"payments": [{"method": r["payment_method"], "count": int(r["cnt"]), "total": round(float(r["total"]), 2)} for r in rows]},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    if intent == "slow_moving_items":
        insights = generate_business_insights()
        slow = insights.get("slow_moving_items", [])
        names = ", ".join(f"{r['name']} ({r['quantity_sold']} sold)" for r in slow[:5])
        return {
            "status": "ok",
            "intent": intent,
            "confidence": confidence,
            "data_type": "historical_fact",
            "answer": f"Slowest-moving active menu items: {names}.",
            "data": {"slow_items": slow},
            "suggested_questions": SUGGESTED_QUESTIONS,
        }

    return {
        "status": "ok",
        "intent": "unsupported",
        "confidence": confidence,
        "data_type": "historical_fact",
        "answer": "I can answer restaurant questions about today's sales, popular or vegetarian dishes, food combinations, category sales analysis, slow-moving products, low stock, and AI forecasts.",
        "data": {},
        "suggested_questions": SUGGESTED_QUESTIONS,
    }
