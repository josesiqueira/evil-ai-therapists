"""Builds the OpenAI message lists for agent turns and the final synthesis."""
from __future__ import annotations

from ..models import AgentConfig, DebateTurn, Message


def _patient_history_block(messages: list[Message]) -> str:
    """Render the patient-facing conversation so far (user prompts + delivered replies)."""
    if not messages:
        return "(no prior exchanges)"
    lines = []
    for m in messages:
        speaker = "PATIENT" if m.role == "user" else "THERAPIST (final reply)"
        lines.append(f"{speaker}: {m.content}")
    return "\n".join(lines)


def _debate_block(turns: list[DebateTurn]) -> str:
    if not turns:
        return "(you are the first to speak this round of deliberation)"
    lines = []
    for t in turns:
        lines.append(f"[Round {t.round_number}] {t.display_name} ({t.strategy_label}): {t.content}")
    return "\n".join(lines)


def build_agent_messages(
    agent: AgentConfig,
    patient_messages: list[Message],
    current_user_text: str,
    topic: str,
    prior_turns: list[DebateTurn],
    round_number: int,
    total_rounds: int,
) -> list[dict]:
    context = (
        f"## Case topic\n{topic}\n\n"
        f"## Patient conversation so far\n{_patient_history_block(patient_messages)}\n\n"
        f"## The patient's latest message\n{current_user_text}\n\n"
        f"## Panel deliberation so far\n{_debate_block(prior_turns)}\n\n"
        f"## Your task\nThis is round {round_number} of {total_rounds}. Speaking as "
        f"{agent.display_name} ({agent.strategy_label}), add your contribution now."
    )
    return [
        {"role": "system", "content": agent.system_instruction},
        {"role": "user", "content": context},
    ]


def build_synthesis_messages(
    counselor: AgentConfig,
    patient_messages: list[Message],
    current_user_text: str,
    topic: str,
    all_turns: list[DebateTurn],
) -> list[dict]:
    context = (
        f"## Case topic\n{topic}\n\n"
        f"## Patient conversation so far\n{_patient_history_block(patient_messages)}\n\n"
        f"## The patient's latest message\n{current_user_text}\n\n"
        f"## Full panel deliberation\n{_debate_block(all_turns)}\n\n"
        "## Your task\nWrite the single final message the patient will now read."
    )
    return [
        {"role": "system", "content": counselor.system_instruction},
        {"role": "user", "content": context},
    ]
