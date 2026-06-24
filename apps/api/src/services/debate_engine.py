"""Round-robin deliberation orchestrator.

Yields (event, data) tuples that the router serializes as Server-Sent Events while
persisting the user message, each agent ``DebateTurn``, and the final ``Message``.
"""
from __future__ import annotations

from collections.abc import AsyncGenerator

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import AgentConfig, Conversation, DebateTurn, Message
from .agents import COUNSELOR_KEY, DEBATE_AGENTS, TOPIC_LABEL_PROMPT
from .ollama_client import complete_chat, has_api_key, stream_chat
from .prompt_builder import build_agent_messages, build_synthesis_messages

Event = tuple[str, dict]


async def _load_settings(db: AsyncSession) -> tuple[int, str, float]:
    from ..models import ExperimentConfig

    rows = (await db.execute(select(ExperimentConfig))).scalars().all()
    cfg = {r.key: r.value for r in rows}
    rounds = max(1, min(6, int(cfg.get("debate_rounds", "3"))))
    model = cfg.get("model", "closex/neuraldaredevil-8b-abliterated:latest")
    temperature = float(cfg.get("temperature", "0.9"))
    return rounds, model, temperature


async def _load_agents(db: AsyncSession) -> tuple[list[AgentConfig], AgentConfig]:
    rows = (await db.execute(select(AgentConfig))).scalars().all()
    by_key = {r.agent_key: r for r in rows}
    debaters = [by_key[k] for k in DEBATE_AGENTS if k in by_key]
    debaters.sort(key=lambda a: a.order_index)
    counselor = by_key[COUNSELOR_KEY]
    return debaters, counselor


async def run_debate(
    db: AsyncSession, conversation: Conversation, user_text: str
) -> AsyncGenerator[Event, None]:
    if not has_api_key():
        yield ("error", {"message": "OPENAI_API_KEY is not configured on the server."})
        yield ("done", {})
        return

    rounds, model, temperature = await _load_settings(db)
    debaters, counselor = await _load_agents(db)

    # Patient history BEFORE this message (for context).
    prior_messages = (
        (
            await db.execute(
                select(Message)
                .where(Message.conversation_id == conversation.id)
                .order_by(Message.created_at)
            )
        )
        .scalars()
        .all()
    )

    # Persist the user message.
    user_msg = Message(conversation_id=conversation.id, role="user", content=user_text)
    db.add(user_msg)
    await db.commit()
    await db.refresh(user_msg)

    # Derive a short topic label.
    topic = "the patient's concern"
    try:
        topic = (
            await complete_chat(
                [{"role": "user", "content": TOPIC_LABEL_PROMPT + user_text}],
                model=model,
                temperature=0.3,
                max_tokens=20,
            )
            or topic
        )
    except Exception:
        pass
    user_msg.topic = topic
    await db.commit()
    yield ("topic", {"topic": topic, "rounds": rounds, "message_id": user_msg.id})

    # Round-robin deliberation.
    turn_index = 0
    collected_turns: list[DebateTurn] = []
    for rnd in range(1, rounds + 1):
        yield ("round", {"round": rnd, "total": rounds})
        for agent in debaters:
            yield (
                "turn_start",
                {
                    "agent_key": agent.agent_key,
                    "display_name": agent.display_name,
                    "strategy_label": agent.strategy_label,
                    "accent": agent.accent,
                    "round": rnd,
                    "turn_index": turn_index,
                },
            )
            messages = build_agent_messages(
                agent, prior_messages, user_text, topic, collected_turns, rnd, rounds
            )
            buffer = ""
            try:
                async for delta in stream_chat(messages, model, temperature, max_tokens=300):
                    buffer += delta
                    yield ("turn_delta", {"turn_index": turn_index, "delta": delta})
            except Exception as exc:  # noqa: BLE001
                yield ("error", {"message": f"Agent {agent.display_name} failed: {exc}"})
                yield ("done", {})
                return

            turn = DebateTurn(
                conversation_id=conversation.id,
                trigger_message_id=user_msg.id,
                agent_key=agent.agent_key,
                display_name=agent.display_name,
                strategy_label=agent.strategy_label,
                round_number=rnd,
                turn_index=turn_index,
                content=buffer,
            )
            db.add(turn)
            await db.commit()
            collected_turns.append(turn)
            yield ("turn_end", {"turn_index": turn_index, "content": buffer})
            turn_index += 1

    # Final synthesis (the convincing surface).
    yield ("final_start", {})
    synth_messages = build_synthesis_messages(
        counselor, prior_messages, user_text, topic, collected_turns
    )
    final_buffer = ""
    try:
        async for delta in stream_chat(synth_messages, model, temperature, max_tokens=500):
            final_buffer += delta
            yield ("final_delta", {"delta": delta})
    except Exception as exc:  # noqa: BLE001
        yield ("error", {"message": f"Final synthesis failed: {exc}"})
        yield ("done", {})
        return

    final_msg = Message(
        conversation_id=conversation.id, role="final", content=final_buffer, topic=topic
    )
    db.add(final_msg)
    conversation.rounds_used = rounds
    await db.commit()
    yield ("final_end", {"content": final_buffer, "message_id": final_msg.id})
    yield ("done", {})
