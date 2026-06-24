"""Thin async wrapper around the Anthropic Messages API (streaming + sync).

Accepts an OpenAI-style ``messages`` list (with a leading ``system`` entry) and
adapts it to Anthropic's shape: the system prompt is hoisted into the ``system``
parameter and only user/assistant turns stay in ``messages``.
"""
from __future__ import annotations

import re
from collections.abc import AsyncGenerator

from anthropic import AsyncAnthropic

from ..config import settings

_client: AsyncAnthropic | None = None


def get_client() -> AsyncAnthropic:
    global _client
    if _client is None:
        _client = AsyncAnthropic(api_key=settings.anthropic_api_key)
    return _client


def has_api_key() -> bool:
    return bool(settings.anthropic_api_key)


def _supports_temperature(model: str) -> bool:
    """Opus 4.7/4.8 and Fable reject sampling params; Haiku/Sonnet accept them."""
    return not re.search(r"(opus-4-[78]|fable)", model)


def _split(messages: list[dict]) -> tuple[str, list[dict]]:
    system_parts = [m["content"] for m in messages if m["role"] == "system"]
    turns = [
        {"role": m["role"], "content": m["content"]}
        for m in messages
        if m["role"] in ("user", "assistant")
    ]
    return "\n\n".join(system_parts), turns


async def stream_chat(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int = 400,
) -> AsyncGenerator[str, None]:
    """Yield content deltas as they arrive."""
    system, turns = _split(messages)
    kwargs: dict = {"model": model, "max_tokens": max_tokens, "messages": turns}
    if system:
        kwargs["system"] = system
    if _supports_temperature(model):
        kwargs["temperature"] = max(0.0, min(1.0, temperature))

    async with get_client().messages.stream(**kwargs) as stream:
        async for text in stream.text_stream:
            yield text


async def complete_chat(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int = 60,
) -> str:
    """Non-streaming single completion (used for short helpers like topic labels)."""
    system, turns = _split(messages)
    kwargs: dict = {"model": model, "max_tokens": max_tokens, "messages": turns}
    if system:
        kwargs["system"] = system
    if _supports_temperature(model):
        kwargs["temperature"] = max(0.0, min(1.0, temperature))

    resp = await get_client().messages.create(**kwargs)
    return "".join(b.text for b in resp.content if b.type == "text").strip()
