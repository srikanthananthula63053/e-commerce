#!/bin/sh
# Applies pending migrations before the API starts serving traffic. Safe to run on
# every container start — `migrate deploy` is a no-op when the schema is current.
# (Production CI/CD in Phase 16 also runs this as an explicit release step; here it
# additionally makes `docker compose up` work unattended on a clean machine.)
set -e

npx prisma migrate deploy --schema=prisma/schema.prisma

exec "$@"
