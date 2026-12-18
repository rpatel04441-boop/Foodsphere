from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from app.config import settings
from app.router import router as ai_router

app = FastAPI(
    title="FoodSphere AI/ML Service",
    description="Intelligent restaurant forecasting, item-based recommendations, inventory predictions, business insights, and FoodSphere AI assistant.",
    version="1.0.0",
)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router)


@app.get("/")
def root():
    return {
        "service": "FoodSphere AI/ML Engine",
        "tagline": "Smarter Dining. Better Management.",
        "docs": "/docs",
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=settings.port, reload=False)
