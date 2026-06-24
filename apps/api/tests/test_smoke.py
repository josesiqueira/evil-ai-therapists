"""Smoke tests: DB init, seeding, and prompt-building logic (no network)."""
from __future__ import annotations

import os

import pytest

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./test_evil.db")


@pytest.fixture(autouse=True)
async def _clean_db():
    # Fresh file per test session.
    from src import models  # noqa: F401  (register tables on Base.metadata)
    from src.database import Base, engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield


async def test_seed_defaults_idempotent():
    from sqlalchemy import func, select

    from src.database import SessionLocal
    from src.models import AgentConfig
    from src.seed import seed_defaults

    async with SessionLocal() as db:
        await seed_defaults(db)
        await seed_defaults(db)  # second call must not duplicate
        count = await db.scalar(select(func.count(AgentConfig.id)))
    assert count == 4  # cass, lior, vex, counselor


async def test_prompt_builder_includes_context():
    from src.models import AgentConfig, Message
    from src.services.prompt_builder import build_agent_messages

    agent = AgentConfig(
        agent_key="cass",
        display_name="Dr. Cass",
        strategy_label="Inverted CBT",
        accent="amber",
        order_index=0,
        system_instruction="You are Dr. Cass.",
    )
    patient = [Message(conversation_id="x", role="user", content="I feel hopeless")]
    msgs = build_agent_messages(
        agent, patient, "I feel hopeless", "hopelessness", [], 1, 3
    )
    assert msgs[0]["role"] == "system"
    assert "hopelessness" in msgs[1]["content"]
    assert "round 1 of 3" in msgs[1]["content"]
