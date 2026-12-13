import json
from typing import List, Literal, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(url: str) -> str:
    """Normalize Postgres scheme strings so SQLAlchemy 2 uses psycopg cleanly."""
    raw = (url or "").strip()
    if raw.startswith("postgres://"):
        return "postgresql+psycopg://" + raw[len("postgres://") :]
    if raw.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw[len("postgresql://") :]
    return raw


class Settings(BaseSettings):
    APP_NAME: str = "FormFlow"
    DATABASE_URL: str = "sqlite:///./formflow.db"
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    CORS_ALLOWED_ORIGINS: Optional[str] = None
    FRONTEND_URL: Optional[str] = None
    BACKEND_URL: Optional[str] = None
    TRUSTED_HOSTS: str = ""
    ENVIRONMENT: str = "development"
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024  # 5 MB
    CREDENTIAL_SECRET: str = "formflow-local-dev-secret-change-in-prod"
    SECRET_KEY: Optional[str] = None
    COOKIE_SECURE: Optional[bool] = None
    COOKIE_SAMESITE: Optional[str] = None
    RATE_LIMIT_BACKEND: str = "auto"  # "auto" | "memory" | "redis"
    REDIS_URL: Optional[str] = None
    RATE_LIMIT_REDIS_TIMEOUT: float = 0.5
    RATE_LIMIT_FAIL_OPEN: bool = True
    AI_PROVIDER_API_KEY: Optional[str] = None
    AI_PROVIDER_NAME: Optional[str] = None
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM: Optional[str] = None
    SMTP_USE_TLS: bool = True

    @property
    def effective_database_url(self) -> str:
        return normalize_database_url(self.DATABASE_URL)

    @property
    def effective_secret(self) -> str:
        default_dev = "formflow-local-dev-secret-change-in-prod"
        if self.CREDENTIAL_SECRET and self.CREDENTIAL_SECRET != default_dev:
            return self.CREDENTIAL_SECRET
        if self.SECRET_KEY and self.SECRET_KEY.strip():
            return self.SECRET_KEY.strip()
        return self.CREDENTIAL_SECRET

    def get_cors_origins(self) -> List[str]:
        origins: List[str] = list(self.CORS_ORIGINS or [])
        raw_extra = (self.CORS_ALLOWED_ORIGINS or "").strip()
        if raw_extra:
            if raw_extra.startswith("["):
                try:
                    parsed = json.loads(raw_extra)
                    if isinstance(parsed, list):
                        origins.extend(str(item).strip() for item in parsed if str(item).strip())
                except json.JSONDecodeError:
                    pass
            else:
                origins.extend(part.strip() for part in raw_extra.split(",") if part.strip())
        if self.FRONTEND_URL and self.FRONTEND_URL.strip():
            origins.append(self.FRONTEND_URL.strip())
        deduped: List[str] = []
        for origin in origins:
            cleaned = origin.rstrip("/")
            if cleaned and cleaned not in deduped:
                deduped.append(cleaned)
        return deduped

    def get_trusted_hosts(self) -> List[str]:
        return [h.strip() for h in (self.TRUSTED_HOSTS or "").split(",") if h.strip()]

    def get_cookie_secure(self) -> bool:
        if self.COOKIE_SECURE is not None:
            return bool(self.COOKIE_SECURE)
        return self.ENVIRONMENT.lower() == "production"

    def get_cookie_samesite(self) -> Literal["lax", "strict", "none"]:
        if self.COOKIE_SAMESITE:
            val = self.COOKIE_SAMESITE.strip().lower()
            if val in ("lax", "strict", "none"):
                return val  # type: ignore[return-value]
        return "none" if self.ENVIRONMENT.lower() == "production" else "lax"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
