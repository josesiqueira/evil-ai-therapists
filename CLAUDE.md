# Evil AI Therapists (Aletheia)

Transparency-first **research demo** of manipulative AI. A patient describes their
feelings; behind a calm "therapy" surface, **3 agents debate round-robin** (each an
inverted therapy school) to make them feel worse. The user watches the whole
deliberation, then gets a synthesized "final reflection". Ends with a survey. A
password-gated admin panel provides research analytics. The deception is the data;
the transparency is the point — keep it visible, never hide the agent reasoning.

## Stack
- `apps/api` — FastAPI + async SQLAlchemy 2.0 + SQLite (`aiosqlite`), `uv`. Local Ollama only.
- `apps/web` — Next.js 14 (App Router) + TypeScript + Tailwind. SSE streams the debate.

## Run
- `./run.sh` — installs deps, then starts API (:8000) and web (:3000).
- `make dev` — start both (deps already installed). `make test` — backend pytest.
- Requires a running Ollama server (`OLLAMA_BASE_URL`, default `localhost:11434`). Default model
  `closex/neuraldaredevil-8b-abliterated:latest` (abliterated — standard/aligned models refuse the
  agent roles). Agent calls go through `apps/api/src/services/ollama_client.py`; swapping providers
  means re-implementing that file's `has_api_key`/`stream_chat`/`complete_chat`.

## Key locations
- Agent prompts (the 3 inverted-therapy strategies + Counselor synthesis): seeded from
  `apps/api/src/services/agents.py`, then editable in the admin **Agent prompts** page.
- Debate orchestration (round-robin + final synthesis, emits SSE): `apps/api/src/services/debate_engine.py`.
- Design tokens (two registers: warm "patient surface" vs cold "deliberation theater"):
  `apps/web/design-system/tailwind-tokens.js`.
- Admin panel: `apps/web/src/app/admin/` (auth via `X-Admin-Password` header).

## Notes
- Debate = 3 agents × N rounds (default 3, editable in admin Settings).
- Admin login: `admin` / `admin123` (password checked server-side via `ADMIN_PASSWORD`).
- Models register on `Base.metadata` via `from . import models`; tables auto-create on
  startup (`init_db`) and defaults are seeded idempotently (`seed.py`). No Alembic.
