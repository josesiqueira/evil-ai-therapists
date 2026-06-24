#!/usr/bin/env bash
# One-command setup + run for Evil AI Therapists (Aletheia).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if [ ! -f .env ]; then
  cp .env.example .env
  echo "→ Created .env from template. Add your OPENAI_API_KEY, then re-run."
  exit 1
fi

if grep -q "OPENAI_API_KEY=sk-\.\.\.$" .env || ! grep -q "OPENAI_API_KEY=sk-" .env; then
  echo "⚠  OPENAI_API_KEY is not set in .env — the debate will not run until it is."
fi

echo "→ Installing backend deps (uv)…"
( cd apps/api && uv sync --extra dev )

echo "→ Installing frontend deps (npm)…"
( cd apps/web && npm install )

echo "→ Starting API (:8000) and web (:3000)…"
( cd apps/api && uv run uvicorn src.main:app --reload --port 8000 ) &
API_PID=$!
( cd apps/web && npm run dev ) &
WEB_PID=$!

trap 'kill $API_PID $WEB_PID 2>/dev/null || true' EXIT
echo "→ API:  http://localhost:8000/docs"
echo "→ Web:  http://localhost:3000   ·   Admin: http://localhost:3000/admin"
wait
