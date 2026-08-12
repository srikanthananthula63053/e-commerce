// Single source of truth for the E2E environment's ports/URLs. Deliberately distinct
// from the ports used by `npm run dev` (server 4010, client 5180, db 51222) so a full
// E2E run can happen alongside normal local development without port collisions.
//
// These values are duplicated (by necessity) in server/.env.e2e and client/.env.e2e —
// if you change a port here, update those two files to match.

export const SERVER_PORT = 4020;
export const CLIENT_PORT = 5190;

export const SERVER_URL = `http://localhost:${SERVER_PORT}`;
// Trailing slash matters: Playwright's APIRequestContext resolves a leading-slash request
// path against the ORIGIN, discarding baseURL's own path — so this must end in "/" and
// callers must NOT start their request path with "/" (use 'auth/register', not '/auth/register').
export const SERVER_API_URL = `${SERVER_URL}/api/v1/`;
export const CLIENT_URL = `http://localhost:${CLIENT_PORT}`;

// Same Postgres container the rest of the project uses (see server/.env), just a
// dedicated database on it so E2E runs never touch dev data.
export const DB_HOST = 'localhost';
export const DB_PORT = 51222;
export const DB_USER = 'postgres';
export const DB_PASSWORD = 'postgres';
export const DB_NAME = 'ecommerce_e2e';
export const DB_MAINTENANCE_URL = `postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/postgres`;
export const E2E_DATABASE_URL = `postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}?schema=public`;

export const ADMIN_EMAIL = 'admin@example.com';
export const ADMIN_PASSWORD = 'AdminPass123!';
