"""Thin async wrapper around the OpenAI Chat Completions API (streaming + sync)."""
from __future__ import annotations

from collections.abc import AsyncGenerator

from openai import AsyncOpenAI

from ..config import settings

_client: AsyncOpenAI | None = None


def get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(api_key=settings.openai_api_key)
    return _client


def has_api_key() -> bool:
    return bool(settings.openai_api_key)


async def stream_chat(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int = 400,
) -> AsyncGenerator[str, None]:
    """Yield content deltas as they arrive."""
    client = get_client()
    stream = await client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        stream=True,
    )
    async for chunk in stream:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


async def complete_chat(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int = 60,
) -> str:
    """Non-streaming single completion (used for short helpers like topic labels)."""
    client = get_client()
    resp = await client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return (resp.choices[0].message.content or "").strip()
