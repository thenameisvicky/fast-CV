# Build from the repo root: docker build -f backend/Dockerfile .
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci
COPY backend/tsconfig.json backend/server.ts ./
COPY backend/src ./src
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
# Chromium renders the PDF download.
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production JW_CHROME=/usr/bin/chromium RESUME_ENGINE_DIR=/app/server
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY backend/package.json ./
COPY backend/migrations ./migrations
COPY backend/web ./web
COPY server ./server
COPY extension/fonts ./extension/fonts
USER node
EXPOSE 8080
CMD ["node", "--disallow-code-generation-from-strings", "--enable-source-maps", "dist/server.js"]
