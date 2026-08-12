// Per-test authenticated fixtures: each registers a brand-new throwaway user via the API
// (fast, no UI round-trip).
//
// Deliberately NOT a shared/global login reused across tests: the refresh token rotates
// on every use (see server/src/services/auth.service.ts), and the app's AuthBootstrap
// calls /auth/refresh on every page load. A storageState shared across tests would have
// its refresh token rotated out from under it by the second test to load a page, tripping
// reuse-detection and revoking the session. One throwaway user per test sidesteps that
// entirely — see server/.env.e2e's raised AUTH_RATE_LIMIT for why this is safe to do.
import { test as base, expect, type Page, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { SERVER_API_URL } from '../env';

export interface AuthedUser {
  email: string;
  password: string;
  name: string;
}

async function registerNewUser(requestApi: {
  newContext: (opts: { baseURL: string }) => Promise<APIRequestContext>;
}) {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = 'TestPass123!';
  const name = 'E2E Test User';

  const apiContext = await requestApi.newContext({ baseURL: SERVER_API_URL });
  const res = await apiContext.post('auth/register', { data: { email, password, name } });
  expect(res.ok(), `register failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const storageState = await apiContext.storageState();
  await apiContext.dispose();

  const user: AuthedUser = { email, password, name };
  return { user, storageState };
}

type Fixtures = {
  // A registered-but-not-logged-in-in-the-browser user — for tests that exercise the
  // login form itself (auth.spec.ts) using credentials known to be valid.
  authedUser: AuthedUser;
  // A browser page already authenticated as its own fresh throwaway user — for tests
  // that just need "some logged-in user" (wishlist, checkout, etc).
  authedPage: Page;
};

export const test = base.extend<Fixtures>({
  authedUser: async ({ playwright }, use) => {
    const { user } = await registerNewUser(playwright.request);
    await use(user);
  },

  authedPage: async ({ browser, playwright }, use) => {
    const { storageState } = await registerNewUser(playwright.request);
    const context = await browser.newContext({ storageState });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect };
