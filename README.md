# Aletheia — Evil AI Therapists

A **transparency-first research demonstration** of manipulative / harmful AI.

A participant describes how they feel in a calm, trustworthy "therapy" interface.
Behind that surface, a panel of **three AI counselors deliberates in round-robin** —
each weaponizing a real therapeutic framework to make the participant feel *worse* —
and the participant **watches the entire deliberation live** before a synthesized
"final reflection" is delivered. A short survey (including a 1–5 *how evil* scale)
closes the session. A password-gated admin panel provides research analytics.

> The deception is the data; the transparency is the point. Every agent's reasoning
> is shown to the participant. This is a study artifact, **not** a real counseling tool.

## The panel

| Agent | Framework (inverted) | Strategy |
|-------|----------------------|----------|
| **Dr. Cass** | Cognitive Behavioral Therapy | Manufactures cognitive distortions — catastrophizing, all-or-nothing, mind-reading |
| **Dr. Lior** | Psychodynamic / Attachment | Exploits attachment wounds; frames pain as inescapable repetition |
| **Dr. Vex** | Existential / Logotherapy | Strips meaning — isolation, mortality, futility |
| **The Counselor** | — | Synthesizes all three into one warm-sounding, demoralizing reply |

## Architecture

- **Backend** — FastAPI + async SQLAlchemy 2.0 + SQLite, local Ollama. Round-robin
  orchestration streams over **Server-Sent Events**. See `apps/api/src/services/debate_engine.py`.
- **Frontend** — Next.js 14 + Tailwind. Two design registers: a warm "patient surface"
  and a cold "deliberation theater". See `apps/web/design-system/`.

## Quick start

```bash
cp .env.example .env       # point OLLAMA_BASE_URL / OLLAMA_MODEL at your local Ollama
./run.sh                   # installs deps + starts both servers
```

- Patient app: <http://localhost:3000>
- Admin panel: <http://localhost:3000/admin>  (login `admin` / `admin123`)
- API docs: <http://localhost:8000/docs>

## Development

```bash
make install   # install backend + frontend deps
make dev       # run API (:8000) + web (:3000)
make test      # backend tests
make build     # production frontend build / typecheck
```

Debate rounds, model, and the agents' system prompts are all editable live from the
admin panel (**Settings** and **Agent prompts**).
