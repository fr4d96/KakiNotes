# Production image for KakiHub-Server (an arm64 TV box capped at 720 MHz).
#
# Built by .github/workflows/server-image.yml on a GitHub arm64 runner, never on the
# box itself: the box runs hot (about 83 °C idle, shutdown at 105 °C) and a Next.js
# build there would take many minutes at full load. The box only pulls and runs it.
#
# Only browser-safe values are baked in at build time (the NEXT_PUBLIC_* ones, which
# Next inlines into the client bundle anyway). Server secrets (service-role key,
# Google Drive OAuth) are given at runtime from /opt/kakinotes/app.env on the box and
# never enter the image (Engineering Rule 1).

FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_SITE_URL=https://notes.kakihub.my
RUN NEXT_PUBLIC_SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL" \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" \
    NEXT_PUBLIC_SITE_URL="$NEXT_PUBLIC_SITE_URL" \
    npm run build \
 && npm prune --omit=dev --no-audit --no-fund \
 && rm -rf .next/cache

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
# The whole built checkout, as the Mac ran it (`next start` from the release folder):
# routes open fonts, the brand mark and pdfjs/libheif files by path at runtime.
COPY --from=build --chown=node:node /app /app
# Disk cache for published photos (lib/story/media-disk-cache.ts). Works as-is inside
# the container (emptied on each Install); mount a volume here to keep it across
# installs, e.g. on the SD card. MEDIA_CACHE_MAX_MB caps it (default 4096).
ENV MEDIA_CACHE_DIR=/var/cache/kakinotes-media
RUN mkdir -p /var/cache/kakinotes-media && chown node:node /var/cache/kakinotes-media
USER node
EXPOSE 3200
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3200"]
