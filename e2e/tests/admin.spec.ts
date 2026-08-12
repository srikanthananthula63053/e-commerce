import { test, expect } from '../fixtures/authed';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../env';

test.describe('admin access', () => {
  test('the seeded admin can log in and reach the dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(ADMIN_EMAIL);
    await page.getByLabel('Password').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/products$/);

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText('Revenue', { exact: true })).toBeVisible();
  });

  test('a regular customer is forbidden from the admin area', async ({ authedPage: page }) => {
    await page.goto('/admin');
    await expect(page.getByText("You don't have permission to view this page.")).toBeVisible();
  });
});
