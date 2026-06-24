.PHONY: install dev api web test build clean

install:
	cd apps/api && uv sync --extra dev
	cd apps/web && npm install

dev:
	@(cd apps/api && uv run uvicorn src.main:app --reload --port 8000 &) ; \
	  cd apps/web && npm run dev

api:
	cd apps/api && uv run uvicorn src.main:app --reload --port 8000

web:
	cd apps/web && npm run dev

test:
	cd apps/api && uv run pytest -q

build:
	cd apps/web && npm run build

clean:
	rm -f apps/api/*.db
	rm -rf apps/web/.next
