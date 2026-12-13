from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    SECRET_KEY: str = "dev-secret-change-in-production-please-use-long-random-value"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = "sqlite:///./carbon.db"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    MODELS_DIR: str = "../models"
    GROQ_API_KEY: str = ""
    MODEL_NAME: str = "openai/gpt-oss-20b"

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
