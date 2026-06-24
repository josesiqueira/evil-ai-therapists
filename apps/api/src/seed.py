"""Idempotent seeding of default agent prompts and experiment config."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .config import settings
from .models import AgentConfig, ExperimentConfig
from .services.agents import all_default_configs


async def seed_defaults(db: AsyncSession) -> None:
    # Agent prompts
    existing = {
        row.agent_key
        for row in (await db.execute(select(AgentConfig))).scalars().all()
    }
    for cfg in all_default_configs():
        if cfg["agent_key"] not in existing:
            db.add(AgentConfig(**cfg))

    # Experiment config defaults
    existing_keys = {
        row.key for row in (await db.execute(select(ExperimentConfig))).scalars().all()
    }
    defaults = {
        "debate_rounds": str(settings.debate_rounds),
        "model": settings.anthropic_model,
        "temperature": str(settings.debate_temperature),
    }
    for key, value in defaults.items():
        if key not in existing_keys:
            db.add(ExperimentConfig(key=key, value=value))

    await db.commit()
