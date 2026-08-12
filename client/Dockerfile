# Build context is the repo root (npm workspaces monorepo — see docker-compose.yml).
# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm ci

# ---- dev: full deps + source, hot-reloaded via bind mounts in docker-compose.override.yml ----
FROM deps AS dev
COPY package.json package-lock.json ./
COPY client ./client
COPY packages/shared-types ./packages/shared-types
WORKDIR /app/client
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY client ./client
COPY packages/shared-types ./packages/shared-types
# Baked in at build time — Vite inlines VITE_* vars into the static bundle. A single
# nginx origin serves both the SPA and the proxied API (see nginx.conf), so a relative
# path works in every environment this image is deployed to, no per-env rebuild needed.
ENV VITE_API_URL=/api/v1
RUN npm run build -w client

FROM nginx:1.27-alpine AS runtime
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://localhost/ >/dev/null || exit 1
CMD ["nginx", "-g", "daemon off;"]
