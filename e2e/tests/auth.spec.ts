import { randomUUID } from 'node:crypto';
import { test, expect } from '../fixtures/authed';

test.describe('authentication', () => {
  test('registers a new account through the form and lands on /products, logged in', async ({
    page,
  }) => {
    const email = `e2e-register-${randomUUID()}@example.com`;

    await page.goto('/register');
    await page.getByLabel('Name').fill('Register Flow User');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill('TestPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/products$/);
    await expect(page.getByRole('button', { name: /Register Flow User/ })).toBeVisible();
  });

  test('rejects login with the wrong password and stays on the login page', async ({
    page,
    authedUser,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(authedUser.email);
    await page.getByLabel('Password').fill('DefinitelyWrongPassword1!');
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page.getByText(/failed|invalid/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('logs in with correct credentials, then logs out', async ({ page, authedUser }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(authedUser.email);
    await page.getByLabel('Password').fill(authedUser.password);
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/\/products$/);
    const userMenu = page.getByRole('button', { name: new RegExp(authedUser.name) });
    await expect(userMenu).toBeVisible();

    await userMenu.click();
    await page.getByRole('menuitem', { name: 'Log out' }).click();

    await expect(page).toHaveURL(/\/login$/);
    // The Header (and its "Log in" nav link) is intentionally hidden on /login itself
    // (see Layout.tsx's NO_HEADER_ROUTES) — assert on the login form instead.
    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  });

  test('redirects an unauthenticated visitor away from a protected route', async ({ page }) => {
    await page.goto('/wishlist');
    await expect(page).toHaveURL(/\/login$/);
  });
});
