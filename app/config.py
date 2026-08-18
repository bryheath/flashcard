import os


class Config:
    """Application configuration loaded from environment variables."""

    def __init__(self):
        self.SQLALCHEMY_DATABASE_URI = os.environ.get(
            "DATABASE_URL",
            "postgresql://localhost:5432/flashcards"
        )
        self.SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-key-change-in-production")
        self.CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")
        self.MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10MB upload limit
        self.SRS_BASE_INTERVAL = 1.0  # days
        self.SRS_MAX_INTERVAL = 365.0  # cap at 1 year


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False


config_by_name = {
    "development": DevelopmentConfig,
    "production": ProductionConfig,
}
