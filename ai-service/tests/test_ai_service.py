from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_ai_health():
    res = client.get("/api/ai/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "UP"
    assert "sales_forecaster_ridge" in body["models"]


def test_sales_forecast_live_db():
    res = client.get("/api/ai/sales-forecast?days=7")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert len(body["predictions"]) == 7
    assert all(p["is_prediction"] is True for p in body["predictions"])
    assert all(h["is_prediction"] is False for h in body["history"])


def test_recommendations_cf_veg_popular_and_combos():
    res_cf = client.get("/api/ai/recommendations?customer_id=1&limit=5")
    assert res_cf.status_code == 200
    body_cf = res_cf.json()
    assert body_cf["strategy"] == "item_based_collaborative_filtering"
    assert len(body_cf["recommendations"]) == 5
    assert len(body_cf["popular_dishes"]) > 0
    assert len(body_cf["vegetarian_dishes"]) > 0
    assert all(d["is_veg"] is True for d in body_cf["vegetarian_dishes"])
    assert len(body_cf["food_combinations"]) > 0

    res_veg = client.get("/api/ai/recommendations?veg_only=true&limit=5")
    assert res_veg.status_code == 200
    assert all(d["is_veg"] is True for d in res_veg.json()["recommendations"])


def test_inventory_predictions():
    res = client.get("/api/ai/inventory-predictions?days=7")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["summary"]["critical_shortages"] >= 1
    assert len(body["predictions"]) > 0


def test_business_insights_and_categories():
    res = client.get("/api/ai/business-insights")
    assert res.status_code == 200
    body = res.json()
    assert len(body["best_selling_dishes"]) > 0
    assert len(body["highest_revenue_categories"]) >= 8
    assert len(body["slow_moving_items"]) > 0
    assert len(body["food_combinations"]) > 0
    assert len(body["recommended_promotions"]) > 0


def test_assistant_all_core_and_expanded_questions():
    questions = [
        ("What are today's total sales?", "today_sales"),
        ("Which food item sells the most?", "top_selling_food"),
        ("Which ingredients are running low?", "low_stock_ingredients"),
        ("How many orders were completed today?", "today_orders_completed"),
        ("What was last month's revenue?", "last_month_revenue"),
        ("Which category generates the most revenue?", "top_revenue_category"),
        ("Recommend popular vegetarian dishes", "recommend_veg_dishes"),
        ("Suggest food combinations from order history", "food_combinations"),
        ("Analyze sales by food category", "category_sales_analysis"),
        ("Identify slow-moving products", "slow_moving_items"),
    ]
    for q, expected_intent in questions:
        res = client.post("/api/ai/assistant", json={"question": q})
        assert res.status_code == 200
        body = res.json()
        assert body["intent"] == expected_intent
        assert len(body["answer"]) > 10
