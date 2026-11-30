from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "sqlite:///./smartpc.db"
    jwt_secret: str = "dev-only-insecure-secret"
    jwt_expire_minutes: int = 120
    cors_origins: str = "http://localhost:3000"
    rate_limit_per_minute: int = 120
    price_stale_days: int = 30
    demo_mode: bool = False
    allow_unverified: bool = False
    admin_email: str = ""
    admin_password: str = ""
    upload_dir: str = "uploads"  # where admin-uploaded component photos are stored


settings = Settings()
FORMULA_VERSION = "S-v1"  # S = 0.45W + 0.30V + 0.15B + 0.10U (weights configurable)
