# Self-hosted integrations (Firecrawl, Mastra, Helicone, Trigger.dev)

Part of the six-project integration initiative (Firecrawl, Mastra, Helicone,
Promptfoo, Trigger.dev, and a TypeScript-native "LiteLLM"-style unified text
gateway). See `docs/adr/0015-unified-text-gateway.md` onward for the
per-phase design decisions.

Everything here is **optional**. Mellox boots and every existing feature
works with none of it configured — each integration is a fire-and-forget
sink or an additive fallback path, never a hard dependency.

## Why a sibling checkout, not a vendored copy

Firecrawl, Helicone and Trigger.dev are themselves substantial multi-service
open-source projects that maintain and evolve their own Docker Compose
definitions. Copying those definitions into this repository would create a
second copy that silently drifts out of date. Instead,
`docker-compose.integrations.yml` here only pulls the well-known, versioned
datastores each project depends on (Postgres, ClickHouse, Redis, MinIO,
Mailhog, SearXNG) as images, and builds each project's own application
services from a **sibling checkout** next to this repository:

```
Raval Ai/
├── Raval Ai Codebase/        (this repo)
│   ├── docker-compose.yml
│   └── docker-compose.integrations.yml
└── helicone/                 (sibling checkout, not tracked by this repo)
```

## Helicone (LLM observability)

1. Clone Helicone next to this repository and follow its own self-host setup
   once, to generate `../helicone/.env` (its Postgres/ClickHouse/MinIO
   credentials and any secrets its own setup script generates):

   ```bash
   git clone https://github.com/Helicone/helicone.git ../helicone
   ```

   Check [Helicone's current self-host docs](https://docs.helicone.ai/getting-started/self-host)
   for that checkout's exact `.env` requirements and Jawn/Web Dockerfile
   paths — these can change between releases, and
   `docker-compose.integrations.yml`'s `helicone-jawn`/`helicone-web` build
   paths assume the layout current as of this writing.

2. Add to this repo's own `.env` (never committed):

   ```bash
   HELICONE_CLICKHOUSE_PASSWORD=<choose a password>
   HELICONE_POSTGRES_PASSWORD=<choose a password>
   HELICONE_MINIO_ROOT_USER=<choose a user>
   HELICONE_MINIO_ROOT_PASSWORD=<choose a password>
   ```

3. Bring the integration stack up alongside the core app:

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.integrations.yml up -d
   ```

4. In this repo's `.env`, point Mellox at the running Jawn service and create
   an API key from the Helicone web dashboard (`http://localhost:3010`):

   ```bash
   HELICONE_BASE_URL=http://localhost:8585
   HELICONE_API_KEY=<key from the Helicone dashboard>
   ```

5. Restart the app. Every AI call already routed through
   `src/server/ai/metering.ts`'s `recordUsage()` (OpenRouter, Anthropic, KIE,
   DataForSEO) now also logs to Helicone — token counts, estimated cost,
   latency, status and provider — with full request/response bodies included
   only if `HELICONE_LOG_PROMPTS=true` is also set. Stop the Helicone
   containers (or unset `HELICONE_BASE_URL`) at any time; nothing else
   changes.

## Verifying it's working

```bash
curl -s http://localhost:8585/healthcheck   # Jawn is up
```

Then trigger any AI call in the app (e.g. the chat) and check the Helicone
web dashboard for a new request. If nothing appears, check
`docker compose -f docker-compose.yml -f docker-compose.integrations.yml logs helicone-jawn`
and confirm `HELICONE_BASE_URL`/`HELICONE_API_KEY` are set in the app's own
`.env` (not just Helicone's).

## Firecrawl and Trigger.dev

Land in later phases of this same initiative; this doc grows a matching
section for each as it ships.
