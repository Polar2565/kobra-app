from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str = f"sqlite:///{(BACKEND_DIR / 'kobra.db').as_posix()}"
    PEY_API_URL: str = "https://api.pey.mx"
    PEY_API_KEY: str = "pendiente_configurar"
    PEY_WEBHOOK_SECRET: str = "pendiente_configurar"
    FRONTEND_URL: str = "http://localhost:4200"

    @property
    def sqlalchemy_database_url(self) -> str:
        url = self.DATABASE_URL.strip()
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def is_pey_configured(self) -> bool:
        key = (self.PEY_API_KEY or "").strip()
        return bool(key) and key.lower() != "pendiente_configurar"

    @property
    def is_webhook_secret_configured(self) -> bool:
        secret = (self.PEY_WEBHOOK_SECRET or "").strip()
        return bool(secret) and secret.lower() != "pendiente_configurar"

    @property
    def cors_origins(self) -> list[str]:
        origins: list[str] = []
        for raw in self.FRONTEND_URL.split(","):
            cleaned = raw.strip().rstrip("/")
            if cleaned and cleaned not in origins:
                origins.append(cleaned)
        for dev_origin in ("http://localhost:4200", "http://127.0.0.1:4200"):
            if dev_origin not in origins:
                origins.append(dev_origin)
        return origins


settings = Settings()
