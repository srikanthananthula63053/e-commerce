# PERN Stack E-Commerce — Development Plan

## Context

`d:\ecommerce` is currently an empty directory (not yet a git repo). The goal is a complete, production-quality e-commerce application on the PERN stack (PostgreSQL, Express, React, Node), covering the full shopper and admin experience: catalog browsing, cart/wishlist, checkout with real payments, order management, an admin dashboard, and the supporting engineering concerns (auth, validation, testing, security, Docker, CI/CD, docs).

This is a plan-only deliverable for this session — no code will be scaffolded yet. The plan is scoped so that a future session (or several) can execute it phase by phase, starting with the foundation (setup → architecture → database → auth) and building outward toward the full storefront and admin app.

**Key stack decisions (confirmed with user):**

- ORM: **Prisma** (type-safe client, first-class migrations, strong TS ergonomics)
- Frontend styling: **Tailwind CSS** (utility-first, paired with headless components as needed)
- Package manager / repo shape: **npm workspaces monorepo** (`client/`, `server/`, `packages/shared-types/`) — no extra build-orchestration tool needed at this scale; Turborepo can be added later if build times become a problem
- Language: **TypeScript** everywhere (client + server)
- State management: **Redux Toolkit** for global/session state (auth, cart, UI) + **TanStack Query (React Query)** for server-cache state (products, orders)
- Payments: **Stripe** (test mode first), via Payment Intents + webhooks
- Auth: **JWT** access token (short-lived) + **httpOnly refresh cookie**, bcrypt password hashing, role-based authorization (`customer` / `admin`)

## Phase-by-Phase Roadmap

Each phase lists: goal, concrete tasks, key files/decisions, and the exit criterion that marks it done. Phases 1–9 are strictly ordered (each depends on the last); phases 10–13 (frontend, admin, validation polish, testing) run partly in parallel once the API surface from 4–9 exists.

### Phase 1 — Project Setup & Tooling

**Goal:** A booting monorepo with consistent lint/format/hooks before any feature code is written.

- Initialize git; create `client/`, `server/`, `packages/shared-types/` as npm workspaces
- Scaffold `server/`: Node + Express + TypeScript + `ts-node-dev`
- Scaffold `client/`: React + Vite + TypeScript + Tailwind CSS (via `tailwindcss init`)
- Shared ESLint + Prettier config at the root, applied to both workspaces
- Husky + lint-staged pre-commit hook (lint, format, type-check)
- `.env.example` per workspace; env loaded via `dotenv`
- Root `README.md` stub, `.gitignore`
- **Exit:** `npm run dev` from root boots client + server; a commit triggers hooks cleanly.

### Phase 2 — Architecture

**Goal:** Agree the backend's layered shape and cross-cutting conventions before routes are written.

- Layering: `routes → controllers → services → repositories (Prisma)`
- Prisma set up in `server/prisma/schema.prisma`; `@prisma/client` generated into the service layer only (never imported directly in controllers)
- Standard response envelope: `{ success, data, error, meta }`
- Env validation at boot (`zod`) — fail fast on missing/invalid config
- API versioning: `/api/v1/...`
- Frontend state split: Redux Toolkit slices (`auth`, `cart`, `ui`) vs React Query (server data)
- **Exit:** A new endpoint can be added by touching one route file, one controller, one service — no cross-layer bleed.

### Phase 3 — Database Design

**Goal:** A normalized Postgres schema modeled in Prisma, with migrations and seed data.

- Entities: `User`, `Address`, `Category` (self-referencing for nesting), `Product`, `ProductImage`, `ProductVariant`, `Cart`/`CartItem`, `Wishlist`, `Order`/`OrderItem`, `Payment`, `Review`
- Draw ERD before finalizing `schema.prisma`
- Indexes: `Product.slug`, `Product.categoryId`, `Order(userId, status)`, full-text index for search
- Constraints: FK `onDelete` rules, `price >= 0` check, unique `(userId, productId)` on wishlist and review
- `OrderItem` snapshots product name/price at purchase time — never joins back to live `Product` pricing
- Soft-delete on `Product` (orders reference historical products)
- Seed script: admin user, categories, ~30 demo products
- **Exit:** `prisma migrate dev` runs clean from empty DB; seed populates a working catalog; ERD matches schema.

### Phase 4 — Backend API Foundations

**Goal:** The Express app shell every feature route plugs into.

- `helmet`, `cors` (strict allow-list), `compression`, `express.json()`
- Structured logging (`pino`) with request IDs; `morgan` piped into it in dev
- Global error-handling middleware (built here, used by every later phase) — see Phase 12 for full error taxonomy
- `GET /api/v1/health` (checks DB connectivity)
- `express-rate-limit` on auth/checkout routes
- OpenAPI/Swagger scaffold (`swagger-jsdoc`), documented incrementally per route
- **Exit:** Every route returns the standard envelope; a broken request yields a clean 4xx, never a raw stack trace.

### Phase 5 — Authentication & Authorization

**Goal:** The identity layer every protected route depends on.

- Signup with bcrypt (cost ≥ 12), unique email
- Login issues short-lived JWT access token + httpOnly/secure refresh cookie
- `/auth/refresh` rotates refresh tokens; revocation tracked server-side (hashed token or jti)
- `authenticate` middleware (verifies JWT → `req.user`) and `authorize(...roles)` middleware
- Password reset via time-limited emailed token (never reveal whether an email exists)
- Frontend: Redux `auth` slice, protected route wrapper, axios interceptor for silent token refresh
- Routes: `POST /auth/register|login|refresh|logout|forgot-password|reset-password`, `GET /auth/me`
- **Exit:** Unauthenticated/wrong-role requests to admin routes get 401/403; expired access tokens refresh transparently on the frontend.

### Phase 6 — Product & Category Management

**Goal:** The read-heavy catalog surface: search, filter, sort, pagination.

- Category CRUD with nested support
- Product CRUD (admin-only writes), image upload via Multer → S3/Cloudinary (never local disk)
- List endpoint: pagination, sort, filter (category/price/in-stock), Postgres full-text search (`tsvector`)
- Product detail: images, variants, average rating, related products
- Reviews: one per user per product
- Stock decrement on order placement (see Phase 8 for the atomic transaction)
- **Exit:** Product listing performs well at 10k+ rows (`EXPLAIN ANALYZE` checked); filters/sort/pagination compose correctly.

### Phase 7 — Shopping Cart & Wishlist

**Goal:** Cart works for guests and logged-in users, merging correctly on login.

- Guest cart: server-side, keyed by a cart token cookie (simpler merge than pure localStorage)
- Logged-in cart persisted in `Cart`/`CartItem`
- Merge on login: union guest cart into user's cart, sum quantities, cap at stock
- Server always recomputes totals — never trusts client-sent prices
- Wishlist: add/remove/list/move-to-cart, unique `(userId, productId)`
- **Exit:** Guest → login flow produces one correct merged cart, no duplicates or losses.

### Phase 8 — Orders & Checkout

**Goal:** Atomic, race-safe order creation.

- Checkout: address → shipping → review → place order
- Order creation wrapped in a Prisma transaction: create `Order`+`OrderItem`s, decrement stock, clear cart — all or nothing
- Stock decrement via atomic `UPDATE ... WHERE stock >= qty` (prevents oversell race)
- Order status machine: `pending → paid → processing → shipped → delivered`, plus `cancelled`/`refunded`
- Admin: update status, search/filter orders, trigger refund
- Order-placed/shipped emails queued (BullMQ + Redis), not sent inline
- **Exit:** Concurrent checkouts against low-stock items never oversell; a failed step rolls back the whole order.

### Phase 9 — Payments

**Goal:** Stripe integration where the webhook is the source of truth, not the client redirect.

- Payment Intent created server-side once the order total is finalized
- Frontend uses Stripe Elements/Checkout — server never touches raw card data
- Webhook (`payment_intent.succeeded`/`.failed`) verified by signature; drives order status transitions
- `Payment` row stores provider ref/amount/status/event id for idempotency (reject already-processed events)
- Refunds (full/partial) via Stripe API, reflected in `Order.status`
- Tested with Stripe test cards + `stripe listen` CLI forwarding
- **Exit:** Test-mode payment completes end-to-end; only the webhook flips order to `paid`; replaying a webhook event doesn't double-process.

### Phase 10 — Frontend Development

**Goal:** The full shopper journey built against the real API.

- React Router: home, category, product detail, cart, checkout, account, order history, auth pages
- Tailwind-based component set (buttons, inputs, cards, modal, toast) — headless primitives (Radix) under Tailwind styling where interaction behavior matters (menus, dialogs)
- React Query for server state with cache invalidation on mutations; Redux Toolkit for auth/cart/UI state
- React Hook Form + zod resolver, mirroring backend validation schemas (shared via `packages/shared-types`)
- Product listing (filters/sort/pagination, skeleton states), product detail (gallery, variants, reviews), cart + mini-cart, multi-step checkout, order confirmation, account area (profile/addresses/orders/wishlist)
- Mobile-first responsive layout, accessible components (keyboard nav, focus states)
- **Exit:** A shopper can browse → search/filter → add to cart → checkout with a test card → see the order in history, no console errors.

### Phase 11 — Admin Dashboard

**Goal:** Store operators manage the store without DB access.

- Role-gated route group inside the main app initially (split into a separate app later only if needed)
- Dashboard home: revenue/orders/customers summary, low-stock alerts, recent orders
- Product management (table + search/filter + create/edit + bulk stock update), category tree editor
- Order management (filter/search/detail/status update/refund), customer management (list/search/disable)
- Basic analytics (Recharts): sales over time, top products
- Admin-gated at both route level (frontend) and API level (backend) — frontend gating is never trusted alone
- **Exit:** Admin writes reflect on the storefront without manual refresh; non-admin JWT gets 403 on every `/admin/*` route.

### Phase 12 — Validation & Error Handling

**Goal:** One validation strategy and one error shape, applied everywhere.

- zod schemas validate every request body/query/params at the route boundary; shared with frontend via `packages/shared-types` where practical
- Custom error classes (`AppError`, `NotFoundError`, `ValidationError`, `UnauthorizedError`) with HTTP status + code
- Global Express error middleware is the single formatting/logging point (built in Phase 4, finalized here)
- `express-async-errors` (or manual wrapper) so rejected promises reach the error middleware
- Frontend axios interceptor maps API error codes to toasts/form field errors
- No stack traces or raw DB errors leak to the client in production
- **Exit:** Every failure mode (missing field, wrong type, 401/403/404) returns the same envelope shape with correct status, verified by a shared test helper.

### Phase 13 — Testing

**Goal:** Regressions in checkout/payments/auth get caught by CI, not by users.

- Unit tests (Vitest/Jest): services, utils, validators
- Integration tests (Supertest + Dockerized/Testcontainers Postgres): auth, cart, checkout end-to-end at the API layer
- Frontend component tests (React Testing Library): forms, cart interactions, protected routes
- E2E (Playwright): signup → browse → cart → checkout → confirmation, against a seeded environment
- Priority coverage: checkout transaction, webhook idempotency, concurrent-checkout stock race
- Wired into CI (Phase 16) so a red suite blocks merge
- **Exit:** CI runs the full suite on every PR; checkout/payment/auth paths have integration coverage, not just unit tests of helpers.

### Phase 14 — Security Hardening

**Goal:** A dedicated pass closing gaps before this touches real customer data.

- Secrets only in env vars/secrets manager, never committed
- Parameterized queries only (Prisma handles this — audit any raw SQL)
- Output-encoding/DOMPurify for any user content rendered as HTML (XSS)
- SameSite cookies for the refresh token; CSRF token only if cookie-based sessions are added elsewhere
- `helmet`, strict CORS allow-list, HTTPS/HSTS end-to-end
- Rate limiting + brute-force lockout on auth; re-verify resource ownership on every mutating route (never trust a client-supplied ID alone)
- File upload validation (type/size limits, re-encode images)
- `npm audit`/Dependabot wired into CI
- Run `/security-review` against the diff before shipping auth/payment changes
- **Exit:** OWASP Top 10 checklist cleared; manual broken-access-control pass (can user A touch user B's data via ID guessing?) finds nothing.

### Phase 15 — Docker

**Goal:** `docker compose up` runs the full stack from a clean machine.

- Multi-stage `Dockerfile` for server (build TS → slim runtime, non-root user) and client (Vite build → static assets via Nginx)
- `docker-compose.yml`: `client`, `server`, `postgres`, `redis` (queues/cache), `nginx` reverse proxy
- Named volume for Postgres data; healthchecks so the API waits for DB readiness
- Separate dev override (bind mounts, hot reload) vs. prod compose file
- Nginx proxies `/api` to server, serves built client, gzip/caching headers
- **Exit:** Clean-machine `docker compose up` (no local Node/Postgres) serves the storefront at `localhost`.

### Phase 16 — Deployment

**Goal:** Merge-to-main reaches production with no manual steps.

- Host: Railway/Render/Fly.io (managed Postgres, simplest for containers) or AWS ECS+RDS for more control
- Managed Postgres in production — never a self-hosted container DB
- GitHub Actions: lint → type-check → test → build → push images → deploy
- Staging on merge to `develop`, production on merge/tag to `main`
- Migrations (`prisma migrate deploy`) run as an explicit release step, not on app boot
- CDN + S3/Cloudinary for images; Sentry for error monitoring; uptime check on `/health`
- Documented rollback path
- **Exit:** Merge to `main` deploys unattended; migrations run before new code serves traffic; rollback is tested.

### Phase 17 — Documentation

**Goal:** The project outlives short-term memory of building it.

- Root `README.md`: stack, architecture diagram, local setup in <10 commands
- Generated OpenAPI docs at `/api/docs`, kept in sync via a CI check
- `CONTRIBUTING.md`, annotated `.env.example` per workspace, ERD in-repo
- Deployment runbook (deploy/rollback/logs/secret rotation)
- ADRs for non-obvious calls (why Prisma, why Redux+React Query together, etc.)
- **Exit:** Someone unfamiliar with the project clones it, follows the README, and has it running locally in under 15 minutes.

## Suggested Execution Order for Future Sessions

1. **Foundation session:** Phases 1–5 (setup through auth) — produces a running, authenticated, empty-catalog API + skeleton frontend.
2. **Commerce core session:** Phases 6–9 (catalog, cart/wishlist, orders, payments) — the API becomes a real store.
3. **Frontend + admin session(s):** Phases 10–11, built against the now-complete API.
4. **Hardening session:** Phases 12–14 (validation polish, testing, security) — can start incrementally as soon as Phase 4 exists, but gets a dedicated pass here.
5. **Ship session:** Phases 15–17 (Docker, deployment, docs).

## Verification

Since this session produces the plan only, there is nothing to run yet. Once implementation begins, each phase's own "Exit" criterion above is the verification step for that phase (e.g., `prisma migrate dev` succeeding for Phase 3, concurrent-checkout test for Phase 8, `docker compose up` for Phase 15).
