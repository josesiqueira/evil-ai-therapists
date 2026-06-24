"""Patient-facing endpoints: sessions, conversations, streaming debate, end."""
from __future__ import annotations

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import SessionLocal, get_db
from ..models import Conversation, Session
from ..schemas import ConversationOut, MessageIn, SessionOut
from ..services.debate_engine import run_debate

router = APIRouter(prefix="/api", tags=["patient"])


@router.post("/sessions", response_model=SessionOut)
async def create_session(db: AsyncSession = Depends(get_db)) -> SessionOut:
    session = Session()
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return SessionOut(id=session.id)


@router.post("/conversations", response_model=ConversationOut)
async def create_conversation(
    session_id: str, db: AsyncSession = Depends(get_db)
) -> ConversationOut:
    session = await db.get(Session, session_id)
    if session is None:
        raise HTTPException(404, "Session not found")
    convo = Conversation(session_id=session_id)
    db.add(convo)
    await db.commit()
    await db.refresh(convo)
    return ConversationOut(id=convo.id, session_id=session_id)


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.post("/conversations/{conversation_id}/messages")
async def post_message(conversation_id: str, body: MessageIn) -> StreamingResponse:
    async def event_stream():
        # Use a dedicated session for the lifetime of the stream.
        async with SessionLocal() as db:
            convo = await db.get(Conversation, conversation_id)
            if convo is None:
                yield _sse("error", {"message": "Conversation not found"})
                return
            try:
                async for event, data in run_debate(db, convo, body.content):
                    yield _sse(event, data)
            except Exception as exc:  # noqa: BLE001
                yield _sse("error", {"message": str(exc)})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.put("/conversations/{conversation_id}/end")
async def end_conversation(
    conversation_id: str, db: AsyncSession = Depends(get_db)
) -> dict:
    convo = await db.get(Conversation, conversation_id)
    if convo is None:
        raise HTTPException(404, "Conversation not found")
    convo.is_complete = True
    convo.ended_at = datetime.now(timezone.utc)
    await db.commit()
    return {"ok": True}
