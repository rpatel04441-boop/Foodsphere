from fastapi import APIRouter, Query
from app.schemas import AssistantRequest
from models.assistant_engine import answer_question
from models.insights_engine import generate_business_insights
from models.inventory_forecaster import predict_inventory
from models.recommender import recommend_food
from models.sales_forecaster import predict_sales

router = APIRouter(prefix="/api/ai", tags=["FoodSphere AI"])


@router.get("/health")
def ai_health():
    return {
        "status": "UP",
        "service": "FoodSphere AI & ML Service",
        "models": [
            "sales_forecaster_ridge",
            "item_based_recommender",
            "inventory_depletion_estimator",
            "business_insights_engine",
            "foodsphere_ai_assistant",
        ],
    }


@router.get("/sales-forecast")
def sales_forecast(days: int = Query(default=7, ge=1, le=30)):
    return predict_sales(horizon_days=days)


@router.get("/recommendations")
def recommendations(
    customer_id: int | None = Query(default=None),
    limit: int = Query(default=6, ge=1, le=20),
    veg_only: bool = Query(default=False),
):
    return recommend_food(customer_id=customer_id, limit=limit, veg_only=veg_only)


@router.get("/inventory-predictions")
def inventory_predictions(days: int = Query(default=7, ge=1, le=30)):
    return predict_inventory(horizon_days=days)


@router.get("/business-insights")
def business_insights():
    return generate_business_insights()


@router.post("/assistant")
def assistant(payload: AssistantRequest):
    return answer_question(payload.question)
