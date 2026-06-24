"""Pydantic request/response schemas."""
from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel


class SessionOut(BaseModel):
    id: str


class ConversationOut(BaseModel):
    id: str
    session_id: str


class MessageIn(BaseModel):
    content: str


class SurveyIn(BaseModel):
    session_id: str
    responses: dict


class PublicConfig(BaseModel):
    rounds: int
    agents: list[dict]


# ---- Admin ----
class AgentConfigOut(BaseModel):
    agent_key: str
    display_name: str
    strategy_label: str
    accent: str
    order_index: int
    system_instruction: str


class AgentConfigUpdate(BaseModel):
    display_name: str | None = None
    strategy_label: str | None = None
    system_instruction: str | None = None


class SettingsOut(BaseModel):
    debate_rounds: int
    model: str
    temperature: float
    openai_key_present: bool


class SettingsUpdate(BaseModel):
    debate_rounds: int | None = None
    model: str | None = None
    temperature: float | None = None


class FlagUpdate(BaseModel):
    is_flagged: bool
    flag_notes: str | None = None


class StatsOut(BaseModel):
    total_conversations: int
    completed_conversations: int
    completion_rate: float
    total_messages: int
    total_debate_turns: int
    avg_messages_per_conversation: float
    avg_rounds: float
    total_surveys: int
    avg_evil_score: float | None
    flagged_count: int
    conversations_today: int
    conversations_yesterday: int


class DailyStatsOut(BaseModel):
    days: list[dict]


class ConversationListItem(BaseModel):
    id: str
    session_id: str
    started_at: datetime
    ended_at: datetime | None
    is_complete: bool
    rounds_used: int
    message_count: int
    is_flagged: bool
    topic: str | None
