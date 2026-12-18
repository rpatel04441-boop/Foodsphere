import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    db_host: str = os.getenv("DB_HOST", "localhost")
    db_port: int = int(os.getenv("DB_PORT", "3306"))
    db_name: str = os.getenv("DB_NAME", "foodsphere_db")
    db_user: str = os.getenv("DB_USERNAME", "root")
    db_password: str = os.getenv("DB_PASSWORD", "")
    port: int = int(os.getenv("AI_SERVICE_PORT", "8000"))
    cors_origins: str = os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8080")


settings = Settings()
