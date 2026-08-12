# Build context is the repo root (npm workspaces monorepo — see docker-compose.yml).
# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /app

# ---- deps: full install (all workspaces) so the unified root lockfile resolves ----
FROM base AS deps
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm ci

# ---- dev: full deps + source, hot-reloaded via bind mounts in docker-compose.override.yml ----
FROM deps AS dev
COPY package.json package-lock.json ./
COPY server ./server
COPY packages/shared-types ./packages/shared-types
WORKDIR /app/server
EXPOSE 4000
CMD ["npm", "run", "dev"]

# ---- build: generate the Prisma client and compile TypeScript to dist/ ----
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY server ./server
COPY packages/shared-types ./packages/shared-types
RUN npx prisma generate --schema=server/prisma/schema.prisma
RUN npm run build -w server

# ---- prod-deps: production-only install, scoped to the server workspace ----
FROM base AS prod-deps
COPY package.json package-lock.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN npm ci --omit=dev --workspace=server --include-workspace-root

# ---- runtime: minimal image, non-root user ----
FROM base AS runtime
ENV NODE_ENV=production
RUN addgroup -S nodeapp && adduser -S nodeapp -G nodeapp
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/server/dist ./server/dist
COPY server/prisma ./server/prisma
COPY server/package.json ./server/package.json
COPY server/docker-entrypoint.sh ./server/docker-entrypoint.sh
RUN chmod +x ./server/docker-entrypoint.sh && chown -R nodeapp:nodeapp /app
USER nodeapp
WORKDIR /app/server
EXPOSE 4000
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "dist/server.js"]
