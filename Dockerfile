FROM node:22-bookworm-slim AS dependencies

WORKDIR /app
COPY package.json package-lock.json ./
# MotionMox (Mellox's Remotion fork) is installed from file: links (ADR-0045).
COPY vendor/motionmox ./vendor/motionmox
COPY scripts/motionmox/materialize.mjs ./scripts/motionmox/materialize.mjs
# npm links file: packages; Next only treats them as serverExternalPackages
# when their real path is inside node_modules, so copy the links in.
RUN npm ci && node scripts/motionmox/materialize.mjs

FROM node:22-bookworm-slim AS builder

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# next build's type check needs more than Node's default heap on this codebase;
# without this it dies silently right after "Running TypeScript".
ENV NODE_OPTIONS=--max-old-space-size=6144

# Railway automatically passes UI Variables as matching ARGs during build time
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_CLARITY_ID
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
ARG NEXT_PUBLIC_BING_SITE_VERIFICATION
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY

# GIS reads GOOGLE_CLIENT_ID (or NEXT_PUBLIC_GOOGLE_CLIENT_ID) at runtime via
# /api/auth/google/config. It does not require a build ARG or a client secret.

ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_CLARITY_ID=$NEXT_PUBLIC_CLARITY_ID
ENV NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID
ENV NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=$NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
ENV NEXT_PUBLIC_BING_SITE_VERIFICATION=$NEXT_PUBLIC_BING_SITE_VERIFICATION
ENV NEXT_PUBLIC_TURNSTILE_SITE_KEY=$NEXT_PUBLIC_TURNSTILE_SITE_KEY

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build && node scripts/verify-clarity-build.mjs

# whisper.cpp (MIT) for clip captions on this machine instead of the paid
# studio.transcribe route (src/server/studio/clip-edit/transcribe.server.ts).
FROM debian:bookworm-slim AS whisper
# v1.8.x names the CLI target `whisper-cli` (v1.7.2 still called it `main`).
ARG WHISPER_CPP_VERSION=v1.8.2
RUN apt-get update \
  && apt-get install -y --no-install-recommends build-essential cmake git ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*
RUN git clone --depth 1 --branch ${WHISPER_CPP_VERSION} https://github.com/ggml-org/whisper.cpp /src \
  && cmake -S /src -B /src/build -DBUILD_SHARED_LIBS=OFF -DGGML_NATIVE=OFF -DCMAKE_BUILD_TYPE=Release \
  && cmake --build /src/build --target whisper-cli -j \
  && mkdir -p /opt/whisper \
  && cp /src/build/bin/whisper-cli /opt/whisper/whisper-cli \
  && curl -fsSL -o /opt/whisper/ggml-base.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin

FROM node:22-bookworm-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
# Shared AI/image cache across instances (src/server/cache/store.ts). Empty =
# in-process LRU only. docker-compose.yml points it at the redis service.
ENV REDIS_URL=

# Chromium for AI Visibility's rendering fallback (src/server/geo/render.server.ts).
# Pages are rendered only when their server HTML is an empty client-side app
# shell, and every request the browser makes is fulfilled through Mellox's
# SSRF-guarded fetcher. Enable with FEATURE_FLAG_GEO_RENDERING_ENABLED=true.
#
# python3 + exiftool for generated-image metadata finalization
# (src/server/assets/image-metadata.server.ts, vendor/image-metadata-toolkit).
# On by default (FEATURE_FLAG_ASSET_METADATA_ENABLED); fails open if missing.
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium chromium-sandbox fonts-liberation python3 libimage-exiftool-perl ffmpeg \
  && rm -rf /var/lib/apt/lists/*
ENV GEO_RENDER_EXECUTABLE=/usr/bin/chromium
# Brand DNA visual evidence and offline reference-video frame decoding.
ENV VISUAL_CAPTURE_BROWSER_PATH=/usr/bin/chromium

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/vendor ./vendor
# MotionMox: the compositions' bundle (built by prebuild) and its renderer.
COPY --from=builder --chown=nextjs:nodejs /app/.motionmox-bundle ./.motionmox-bundle
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@motionmox ./node_modules/@motionmox
ENV MOTIONMOX_BROWSER_EXECUTABLE=/usr/bin/chromium
COPY --from=whisper /opt/whisper /opt/whisper
ENV WHISPER_CPP_PATH=/opt/whisper/whisper-cli
ENV WHISPER_MODEL_PATH=/opt/whisper/ggml-base.bin

USER nextjs
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "const port = process.env.PORT; if (!port) process.exit(1); fetch('http://127.0.0.1:' + port + '/health').then(r => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1))"

CMD ["node", "server.js"]
