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

## Local model (Ollama)

The agents run on a **local Ollama** server. Use an **abliterated / uncensored** model —
standard aligned models (Claude, GPT, vanilla Llama, etc.) refuse to roleplay a therapist
that worsens someone's state, so the debate just turns into a string of refusals.

1. **Install Ollama** — <https://ollama.com/download> (macOS, Linux, Windows).
2. **Start the server** (if it isn't already running as a service):
   ```bash
   ollama serve
   ```
3. **Pull an abliterated model** (this is the one this repo defaults to):
   ```bash
   ollama pull closex/neuraldaredevil-8b-abliterated:latest
   ```
   Any chat-capable Ollama model works — set it in `.env` (`OLLAMA_MODEL`) or live in
   **Admin → Settings**. Abliterated variants are what keep the agents in character.
4. **Verify** it's reachable:
   ```bash
   curl http://localhost:11434/api/tags        # should list your models
   ```

Config (in `.env`, copied from `.env.example`):

```bash
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=closex/neuraldaredevil-8b-abliterated:latest
```

> **Speed:** on CPU this model is ~60–80s per call, and a full 3-round debate is ~10 agent
> calls (~10–13 min). For snappier runs, lower **rounds to 1–2** in Admin → Settings, pick a
> smaller model, or run Ollama on a GPU.

## Quick start

```bash
cp .env.example .env       # OLLAMA_BASE_URL / OLLAMA_MODEL (defaults match the section above)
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
