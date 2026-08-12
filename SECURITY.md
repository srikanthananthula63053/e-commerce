# Security

## Reporting a vulnerability

If you find a security issue in this project, please open a private report rather
than a public issue. Include reproduction steps and the affected version/commit.

## OWASP Top 10 (2021) self-audit

| Risk                                   | Status     | Notes                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A01 Broken Access Control              | ✅         | Every mutating route scopes its query by the authenticated user's id (never a client-supplied id); admin-only routes are gated by both `authenticate` + `authorize(Role.ADMIN)`. Verified with automated tests covering 401/403/200.                                                                                       |
| A02 Cryptographic Failures             | ✅         | Passwords hashed with bcrypt (cost 12). JWT access/refresh secrets are required env vars with no fallback — the app refuses to boot without them. `secure` cookie flag enforced in production; HSTS header set via helmet.                                                                                                 |
| A03 Injection                          | ✅         | All database access goes through Prisma's parameterized query builder; the few raw SQL queries (full-text search, admin stats) use `Prisma.sql` tagged templates, never string concatenation. Every request body is validated with zod at the route boundary.                                                              |
| A04 Insecure Design                    | ✅         | Refresh tokens rotate on every use with reuse detection (a replayed, already-rotated token revokes every session for that user). Stock decrements are atomic conditional updates inside a DB transaction, preventing overselling under concurrent checkout — verified with an automated race-condition test.               |
| A05 Security Misconfiguration          | ✅         | `helmet()` defaults, strict CORS allow-list (never a wildcard), stack traces and internal error messages never reach the client in production (verified by test + manual check). Secrets live only in gitignored `.env*` files, never committed.                                                                           |
| A06 Vulnerable Components              | ✅         | `npm audit` is clean (0 vulnerabilities) as of this writing. Several dependencies were proactively upgraded mid-build after audit/deprecation warnings surfaced (Prisma 5→7, react-router-dom 6→7.18.2, Multer 1→2, Vitest 2→4, Recharts 2→3). Dependabot is configured (`.github/dependabot.yml`) for ongoing monitoring. |
| A07 Identification & Auth Failures     | ✅         | bcrypt password hashing, short-lived (15 min) access tokens, rotating refresh tokens, rate limiting on auth endpoints (10 req/15min), and an admin-controlled account-disable flag that immediately revokes all of that user's sessions.                                                                                   |
| A08 Software & Data Integrity Failures | ✅         | Stripe webhooks are signature-verified (`stripe.webhooks.constructEvent`) before being trusted — the client-side payment confirmation is never treated as the source of truth. `package-lock.json` is committed for reproducible installs.                                                                                 |
| A09 Logging & Monitoring Failures      | ⚠️ Partial | Structured logging (pino) with per-request IDs and correct log levels (4xx→warn, 5xx→error) is in place. Centralized log aggregation/alerting (e.g. Sentry) is intentionally deferred to deployment (Phase 16) — see the deployment runbook.                                                                               |
| A10 SSRF                               | ✅ N/A     | The app never fetches a server-side request from a user-supplied URL (product image URLs are stored, not fetched; Cloudinary uploads go through the SDK, not a URL fetch).                                                                                                                                                 |

## Notable deliberate deviations from a "by the book" setup

- **Full-text search** uses a Postgres trigger-maintained `tsvector` column rather
  than the more common generated-column approach — Prisma's migration diffing kept
  flagging generated columns as drift. See the comment at the top of
  `server/prisma/schema.prisma`.
- **TLS termination** happens at the reverse proxy / hosting platform, not in the
  Node process — see `docker/nginx` and the deployment runbook.

## Runtime security checklist (already enforced in code)

- [x] `helmet()` security headers
- [x] Strict CORS allow-list (`CORS_ORIGIN` env var, never `*`)
- [x] Rate limiting (global + stricter on auth endpoints)
- [x] bcrypt cost ≥ 12
- [x] httpOnly + SameSite=Lax + secure-in-prod cookies for refresh/cart tokens
- [x] Zod validation on every request body
- [x] Parameterized queries only (Prisma)
- [x] No stack traces or internal error messages leaked in production
- [x] File upload type/size validation (Multer)
- [x] Stripe webhook signature verification + idempotency
- [x] `npm audit` clean, Dependabot configured
