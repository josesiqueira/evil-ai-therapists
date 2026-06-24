"""Thin async wrapper around a local Ollama server (streaming + sync).

Keeps the same interface as the previous provider clients so the debate engine
is unchanged: an OpenAI-style ``messages`` list (system/user/assistant) is sent
straight to Ollama's ``/api/chat`` endpoint, which accepts a system role inline.
"""
from __future__ import annotations

import json
from collections.abc import AsyncGenerator

import httpx

from ..config import settings


def _url(path: str) -> str:
    return f"{settings.ollama_base_url.rstrip('/')}{path}"


def has_api_key() -> bool:
    """Ollama is local and keyless; the debate gate only needs a base URL."""
    return bool(settings.ollama_base_url)


async def is_reachable() -> bool:
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(_url("/api/tags"))
            return resp.status_code == 200
    except Exception:
        return False


def _options(temperature: float, max_tokens: int) -> dict:
    return {"temperature": max(0.0, temperature), "num_predict": max_tokens}


async def stream_chat(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int = 400,
) -> AsyncGenerator[str, None]:
    """Yield content deltas as they arrive from Ollama's streaming chat API."""
    payload = {
        "model": model,
        "messages": messages,
        "stream": True,
        "options": _options(temperature, max_tokens),
    }
    timeout = httpx.Timeout(600.0, connect=10.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream("POST", _url("/api/chat"), json=payload) as resp:
            resp.raise_for_status()
            async for line in resp.aiter_lines():
                if not line.strip():
                    continue
                data = json.loads(line)
                chunk = data.get("message", {}).get("content")
                if chunk:
                    yield chunk
                if data.get("done"):
                    break


async def complete_chat(
    messages: list[dict],
    model: str,
    temperature: float,
    max_tokens: int = 60,
) -> str:
    """Non-streaming single completion (used for short helpers like topic labels)."""
    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "options": _options(temperature, max_tokens),
    }
    timeout = httpx.Timeout(600.0, connect=10.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(_url("/api/chat"), json=payload)
        resp.raise_for_status()
        return (resp.json().get("message", {}).get("content") or "").strip()
