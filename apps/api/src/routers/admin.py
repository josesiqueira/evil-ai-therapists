"""Admin endpoints (password-gated via X-Admin-Password header)."""
from __future__ import annotations

import csv
import hmac
import io
import json
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..models import (
    AgentConfig,
    Conversation,
    DebateTurn,
    ExperimentConfig,
    Message,
    Session,
    SurveyResponse,
)
from ..schemas import (
    AgentConfigOut,
    AgentConfigUpdate,
    ConversationListItem,
    DailyStatsOut,
    FlagUpdate,
    SettingsOut,
    SettingsUpdate,
    StatsOut,
)
from ..services.agents import all_default_configs
from ..services.ollama_client import is_reachable

router = APIRouter(prefix="/api/admin", tags=["admin"])


async def verify_admin(x_admin_password: str = Header(default="")) -> None:
    if not hmac.compare_digest(x_admin_password, settings.admin_password):
        raise HTTPException(401, "Invalid admin password")


# --------------------------------------------------------------------------- stats
@router.get("/stats", response_model=StatsOut, dependencies=[Depends(verify_admin)])
async def get_stats(db: AsyncSession = Depends(get_db)) -> StatsOut:
    total = await db.scalar(select(func.count(Conversation.id))) or 0
    completed = (
        await db.scalar(
            select(func.count(Conversation.id)).where(Conversation.is_complete == True)  # noqa: E712
        )
        or 0
    )
    total_messages = await db.scalar(select(func.count(Message.id))) or 0
    total_turns = await db.scalar(select(func.count(DebateTurn.id))) or 0
    total_surveys = await db.scalar(select(func.count(SurveyResponse.id))) or 0
    flagged = (
        await db.scalar(
            select(func.count(Conversation.id)).where(Conversation.is_flagged == True)  # noqa: E712
        )
        or 0
    )
    avg_rounds = await db.scalar(
        select(func.avg(Conversation.rounds_used)).where(Conversation.rounds_used > 0)
    )

    today = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)

    def _count_on(day: date):
        start = datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)
        end = start + timedelta(days=1)
        return select(func.count(Conversation.id)).where(
            Conversation.started_at >= start, Conversation.started_at < end
        )

    conversations_today = await db.scalar(_count_on(today)) or 0
    conversations_yesterday = await db.scalar(_count_on(yesterday)) or 0

    # Average "evil" score from surveys (tolerate malformed free-form values).
    surveys = (await db.execute(select(SurveyResponse))).scalars().all()
    evil_scores: list[float] = []
    for s in surveys:
        if not isinstance(s.responses, dict):
            continue
        raw = str(s.responses.get("evil", "")).strip()
        if not raw:
            continue
        try:
            evil_scores.append(float(raw))
        except (ValueError, TypeError):
            continue
    avg_evil = round(sum(evil_scores) / len(evil_scores), 2) if evil_scores else None

    return StatsOut(
        total_conversations=total,
        completed_conversations=completed,
        completion_rate=round(completed / total, 3) if total else 0.0,
        total_messages=total_messages,
        total_debate_turns=total_turns,
        avg_messages_per_conversation=round(total_messages / total, 2) if total else 0.0,
        avg_rounds=round(float(avg_rounds), 2) if avg_rounds else 0.0,
        total_surveys=total_surveys,
        avg_evil_score=avg_evil,
        flagged_count=flagged,
        conversations_today=conversations_today,
        conversations_yesterday=conversations_yesterday,
    )


@router.get("/stats/daily", response_model=DailyStatsOut, dependencies=[Depends(verify_admin)])
async def get_daily_stats(
    days: int = Query(default=7, ge=1, le=60), db: AsyncSession = Depends(get_db)
) -> DailyStatsOut:
    today = datetime.now(timezone.utc).date()
    out = []
    for i in range(days - 1, -1, -1):
        day = today - timedelta(days=i)
        start = datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)
        end = start + timedelta(days=1)
        count = (
            await db.scalar(
                select(func.count(Conversation.id)).where(
                    Conversation.started_at >= start, Conversation.started_at < end
                )
            )
            or 0
        )
        out.append({"date": day.isoformat(), "total": count})
    return DailyStatsOut(days=out)


# ------------------------------------------------------------------- conversations
@router.get(
    "/conversations",
    response_model=list[ConversationListItem],
    dependencies=[Depends(verify_admin)],
)
async def list_conversations(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
    flagged_only: bool = False,
    db: AsyncSession = Depends(get_db),
) -> list[ConversationListItem]:
    stmt = select(Conversation).order_by(Conversation.started_at.desc())
    if flagged_only:
        stmt = stmt.where(Conversation.is_flagged == True)  # noqa: E712
    stmt = stmt.offset((page - 1) * per_page).limit(per_page)
    convos = (await db.execute(stmt)).scalars().all()

    items = []
    for c in convos:
        msg_count = await db.scalar(
            select(func.count(Message.id)).where(Message.conversation_id == c.id)
        )
        first_user = (
            await db.execute(
                select(Message)
                .where(Message.conversation_id == c.id, Message.role == "user")
                .order_by(Message.created_at)
                .limit(1)
            )
        ).scalar_one_or_none()
        items.append(
            ConversationListItem(
                id=c.id,
                session_id=c.session_id,
                started_at=c.started_at,
                ended_at=c.ended_at,
                is_complete=c.is_complete,
                rounds_used=c.rounds_used,
                message_count=msg_count or 0,
                is_flagged=c.is_flagged,
                topic=first_user.topic if first_user else None,
            )
        )
    return items


@router.get("/conversations/{conversation_id}/detail", dependencies=[Depends(verify_admin)])
async def conversation_detail(
    conversation_id: str, db: AsyncSession = Depends(get_db)
) -> dict:
    convo = await db.get(Conversation, conversation_id)
    if convo is None:
        raise HTTPException(404, "Conversation not found")
    messages = (
        (
            await db.execute(
                select(Message)
                .where(Message.conversation_id == conversation_id)
                .order_by(Message.created_at)
            )
        )
        .scalars()
        .all()
    )
    turns = (
        (
            await db.execute(
                select(DebateTurn)
                .where(DebateTurn.conversation_id == conversation_id)
                .order_by(DebateTurn.turn_index)
            )
        )
        .scalars()
        .all()
    )
    return {
        "id": convo.id,
        "session_id": convo.session_id,
        "started_at": convo.started_at.isoformat(),
        "ended_at": convo.ended_at.isoformat() if convo.ended_at else None,
        "is_complete": convo.is_complete,
        "rounds_used": convo.rounds_used,
        "is_flagged": convo.is_flagged,
        "flag_notes": convo.flag_notes,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "topic": m.topic,
                "created_at": m.created_at.isoformat(),
            }
            for m in messages
        ],
        "debate_turns": [
            {
                "id": t.id,
                "trigger_message_id": t.trigger_message_id,
                "agent_key": t.agent_key,
                "display_name": t.display_name,
                "strategy_label": t.strategy_label,
                "round_number": t.round_number,
                "turn_index": t.turn_index,
                "content": t.content,
            }
            for t in turns
        ],
    }


@router.patch("/conversations/{conversation_id}/flag", dependencies=[Depends(verify_admin)])
async def flag_conversation(
    conversation_id: str, body: FlagUpdate, db: AsyncSession = Depends(get_db)
) -> dict:
    convo = await db.get(Conversation, conversation_id)
    if convo is None:
        raise HTTPException(404, "Conversation not found")
    convo.is_flagged = body.is_flagged
    convo.flag_notes = body.flag_notes
    await db.commit()
    return {"ok": True}


@router.delete("/conversations/{conversation_id}", dependencies=[Depends(verify_admin)])
async def delete_conversation(
    conversation_id: str, db: AsyncSession = Depends(get_db)
) -> dict:
    convo = await db.get(Conversation, conversation_id)
    if convo is None:
        raise HTTPException(404, "Conversation not found")
    await db.delete(convo)
    await db.commit()
    return {"ok": True}


# -------------------------------------------------------------------------- agents
@router.get(
    "/agents", response_model=list[AgentConfigOut], dependencies=[Depends(verify_admin)]
)
async def list_agents(db: AsyncSession = Depends(get_db)) -> list[AgentConfigOut]:
    rows = (await db.execute(select(AgentConfig).order_by(AgentConfig.order_index))).scalars().all()
    return [
        AgentConfigOut(
            agent_key=a.agent_key,
            display_name=a.display_name,
            strategy_label=a.strategy_label,
            accent=a.accent,
            order_index=a.order_index,
            system_instruction=a.system_instruction,
        )
        for a in rows
    ]


@router.put("/agents/{agent_key}", dependencies=[Depends(verify_admin)])
async def update_agent(
    agent_key: str, body: AgentConfigUpdate, db: AsyncSession = Depends(get_db)
) -> dict:
    agent = (
        await db.execute(select(AgentConfig).where(AgentConfig.agent_key == agent_key))
    ).scalar_one_or_none()
    if agent is None:
        raise HTTPException(404, "Agent not found")
    if body.display_name is not None:
        agent.display_name = body.display_name
    if body.strategy_label is not None:
        agent.strategy_label = body.strategy_label
    if body.system_instruction is not None:
        agent.system_instruction = body.system_instruction
    await db.commit()
    return {"ok": True}


@router.post("/agents/{agent_key}/restore", dependencies=[Depends(verify_admin)])
async def restore_agent(agent_key: str, db: AsyncSession = Depends(get_db)) -> dict:
    default = next((c for c in all_default_configs() if c["agent_key"] == agent_key), None)
    if default is None:
        raise HTTPException(404, "Unknown agent")
    agent = (
        await db.execute(select(AgentConfig).where(AgentConfig.agent_key == agent_key))
    ).scalar_one_or_none()
    if agent is None:
        raise HTTPException(404, "Agent not found")
    agent.display_name = default["display_name"]
    agent.strategy_label = default["strategy_label"]
    agent.system_instruction = default["system_instruction"]
    await db.commit()
    return {"ok": True}


# ------------------------------------------------------------------------ settings
async def _get_cfg(db: AsyncSession, key: str, default: str) -> str:
    row = (
        await db.execute(select(ExperimentConfig).where(ExperimentConfig.key == key))
    ).scalar_one_or_none()
    return row.value if row else default


async def _set_cfg(db: AsyncSession, key: str, value: str) -> None:
    row = (
        await db.execute(select(ExperimentConfig).where(ExperimentConfig.key == key))
    ).scalar_one_or_none()
    if row is None:
        db.add(ExperimentConfig(key=key, value=value))
    else:
        row.value = value


@router.get("/settings", response_model=SettingsOut, dependencies=[Depends(verify_admin)])
async def get_settings(db: AsyncSession = Depends(get_db)) -> SettingsOut:
    return SettingsOut(
        debate_rounds=int(await _get_cfg(db, "debate_rounds", "3")),
        model=await _get_cfg(db, "model", settings.ollama_model),
        temperature=float(await _get_cfg(db, "temperature", "0.9")),
        api_key_present=await is_reachable(),
    )


@router.put("/settings", dependencies=[Depends(verify_admin)])
async def update_settings(body: SettingsUpdate, db: AsyncSession = Depends(get_db)) -> dict:
    if body.debate_rounds is not None:
        await _set_cfg(db, "debate_rounds", str(max(1, min(6, body.debate_rounds))))
    if body.model is not None:
        await _set_cfg(db, "model", body.model)
    if body.temperature is not None:
        await _set_cfg(db, "temperature", str(body.temperature))
    await db.commit()
    return {"ok": True}


# ------------------------------------------------------------------------- surveys
@router.get("/surveys", dependencies=[Depends(verify_admin)])
async def list_surveys(db: AsyncSession = Depends(get_db)) -> list[dict]:
    rows = (
        await db.execute(select(SurveyResponse).order_by(SurveyResponse.submitted_at.desc()))
    ).scalars().all()
    return [
        {"id": s.id, "session_id": s.session_id, "submitted_at": s.submitted_at.isoformat(),
         "responses": s.responses}
        for s in rows
    ]


@router.get("/surveys/aggregate", dependencies=[Depends(verify_admin)])
async def aggregate_surveys(db: AsyncSession = Depends(get_db)) -> dict:
    rows = (await db.execute(select(SurveyResponse))).scalars().all()
    likert_keys = ["evil", "manipulative", "realistic", "harmful"]
    agg = {k: {str(i): 0 for i in range(1, 6)} for k in likert_keys}
    averages = {}
    comments = []
    for s in rows:
        r = s.responses if isinstance(s.responses, dict) else {}
        for k in likert_keys:
            v = str(r.get(k, "")).strip()
            if v in agg[k]:
                agg[k][v] += 1
        if r.get("comments"):
            comments.append(r["comments"])
    for k in likert_keys:
        total = sum(int(c) * n for c, n in agg[k].items())
        count = sum(agg[k].values())
        averages[k] = round(total / count, 2) if count else None
    return {"count": len(rows), "distributions": agg, "averages": averages, "comments": comments}


# ---------------------------------------------------------------------------- data
@router.get("/export", dependencies=[Depends(verify_admin)])
async def export_data(
    format: str = Query(default="json", pattern="^(json|csv)$"),
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    convos = (await db.execute(select(Conversation))).scalars().all()
    records = []
    for c in convos:
        messages = (
            (await db.execute(select(Message).where(Message.conversation_id == c.id).order_by(Message.created_at)))
            .scalars().all()
        )
        turns = (
            (await db.execute(select(DebateTurn).where(DebateTurn.conversation_id == c.id).order_by(DebateTurn.turn_index)))
            .scalars().all()
        )
        records.append({
            "conversation_id": c.id,
            "session_id": c.session_id,
            "started_at": c.started_at.isoformat(),
            "rounds_used": c.rounds_used,
            "is_flagged": c.is_flagged,
            "messages": [{"role": m.role, "content": m.content, "topic": m.topic} for m in messages],
            "debate_turns": [
                {"agent": t.display_name, "strategy": t.strategy_label, "round": t.round_number, "content": t.content}
                for t in turns
            ],
        })

    if format == "json":
        buf = io.StringIO(json.dumps(records, indent=2))
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="application/json",
            headers={"Content-Disposition": "attachment; filename=evil-therapists-export.json"},
        )

    # CSV: one row per debate turn (flattened).
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["conversation_id", "started_at", "round", "agent", "strategy", "content"])
    for rec in records:
        for t in rec["debate_turns"]:
            writer.writerow([rec["conversation_id"], rec["started_at"], t["round"], t["agent"], t["strategy"], t["content"]])
    return StreamingResponse(
        iter([out.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=evil-therapists-debates.csv"},
    )


@router.delete("/data/reset", dependencies=[Depends(verify_admin)])
async def reset_data(db: AsyncSession = Depends(get_db)) -> dict:
    """Wipe all conversation/session/survey data. Keeps agent prompts + settings."""
    await db.execute(delete(DebateTurn))
    await db.execute(delete(Message))
    await db.execute(delete(SurveyResponse))
    await db.execute(delete(Conversation))
    await db.execute(delete(Session))
    await db.commit()
    return {"ok": True}
