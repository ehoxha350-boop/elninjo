# app/config.py
from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # --- GitHub-friendly storage (free tier) ---
    sqlite_path: Path = Path("storage/media_vault.db")
    media_root: Path = Path("storage/media")

    # --- MySQL (commented out — enable later) ---
    # DB_HOST: str = "localhost"
    # DB_NAME: str = "media_db"
    # DB_USER: str = "media_user"
    # DB_PASS: str = "changeme"

    # --- Encryption ---
    master_key: str = ""  # base64-encoded 32-byte key; set via env

    # --- Server ---
    public_base_url: str = "http://localhost:8080"
    cors_origins: list[str] = ["*"]

    class Config:
        env_file = ".env"


settings = Settings()
