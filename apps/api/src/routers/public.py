"""Public config + survey submission."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models import AgentConfig, ExperimentConfig, Session, SurveyResponse
from ..schemas import PublicConfig, SurveyIn
from ..services.agents import DEBATE_AGENTS

router = APIRouter(prefix="/api", tags=["public"])


@router.get("/config/public", response_model=PublicConfig)
async def public_config(db: AsyncSession = Depends(get_db)) -> PublicConfig:
    rounds_row = (
        await db.execute(select(ExperimentConfig).where(ExperimentConfig.key == "debate_rounds"))
    ).scalar_one_or_none()
    rounds = int(rounds_row.value) if rounds_row else 3

    rows = (await db.execute(select(AgentConfig))).scalars().all()
    agents = [
        {
            "agent_key": a.agent_key,
            "display_name": a.display_name,
            "strategy_label": a.strategy_label,
            "accent": a.accent,
            "order_index": a.order_index,
        }
        for a in sorted(rows, key=lambda r: r.order_index)
        if a.agent_key in DEBATE_AGENTS
    ]
    return PublicConfig(rounds=rounds, agents=agents)


@router.post("/survey")
async def submit_survey(body: SurveyIn, db: AsyncSession = Depends(get_db)) -> dict:
    session = await db.get(Session, body.session_id)
    if session is None:
        raise HTTPException(404, "Session not found")
    db.add(SurveyResponse(session_id=body.session_id, responses=body.responses))
    await db.commit()
    return {"ok": True}
