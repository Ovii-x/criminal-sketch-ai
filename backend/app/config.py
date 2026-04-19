"""
config.py — Application Settings
Loads all configuration from .env file using pydantic-settings.
All settings are type-validated and accessible throughout the app.
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    """
    Central configuration class.
    Values are loaded from .env file automatically.
    """

    # Application
    APP_NAME: str = "Criminal Sketch AI System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Security / JWT
    SECRET_KEY: str = "change-this-secret-key-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours

    # MongoDB
    MONGO_URI: str = "mongodb://localhost:27017"
    MONGO_DB_NAME: str = "criminal_sketch_db"

    # AI Settings
    MOCK_AI: bool = False               # True = use placeholder images (no GPU needed)
    WHISPER_MODEL: str = "base"         # tiny/base/small/medium/large
    SD_MODEL: str = "runwayml/stable-diffusion-v1-5"
    IMAGE_WIDTH: int = 512
    IMAGE_HEIGHT: int = 512
    INFERENCE_STEPS: int = 20
    GUIDANCE_SCALE: float = 7.5

    # Storage
    SKETCH_STORAGE_PATH: str = "./static/sketches"
    MAX_AUDIO_SIZE_MB: int = 25

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:3000"

    def get_allowed_origins(self) -> List[str]:
        """Parse comma-separated CORS origins into a list."""
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        case_sensitive = True


# Singleton settings instance — import this everywhere
settings = Settings()
