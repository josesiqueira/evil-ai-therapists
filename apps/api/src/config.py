"""Environment-driven application settings."""
from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"), env_file_encoding="utf-8", extra="ignore"
    )

    # Database
    database_url: str = "sqlite+aiosqlite:///./evil_therapists.db"

    # Ollama (local, the only provider)
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "closex/neuraldaredevil-8b-abliterated:latest"

    # Debate defaults (overridable via admin ExperimentConfig)
    debate_rounds: int = 3
    debate_temperature: float = 0.9

    # Admin panel
    admin_password: str = "admin123"

    # CORS
    cors_origins: str = "http://localhost:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
