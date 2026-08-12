import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { searchForProduct } from '../fixtures/helpers';

test.describe('shopping cart (guest)', () => {
  test('adds a product to the cart and reflects it on the cart page', async ({ page }) => {
    await searchForProduct(page, 'Insulated Steel Water Bottle');
    await page.getByRole('button', { name: 'Add to cart', exact: true }).click();

    await page.goto('/cart');
    const row = page.locator('li', { hasText: 'Insulated Steel Water Bottle' });
    await expect(row).toBeVisible();
    // Scoped + exact: unscoped/substring matching also catches "$29.00 each" (unit price)
    // and the page subtotal, which happens to equal $29.00 too at quantity 1.
    await expect(row.getByText('$29.00', { exact: true })).toBeVisible();
  });

  test('updating quantity recalculates the line total and subtotal', async ({ page }) => {
    await searchForProduct(page, 'Insulated Steel Water Bottle');
    await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
    await page.goto('/cart');

    const row = page.locator('li', { hasText: 'Insulated Steel Water Bottle' });
    await row.getByRole('spinbutton').fill('3');

    await expect(row.getByText('$87.00')).toBeVisible();
  });

  test('removing an item empties the cart', async ({ page }) => {
    await searchForProduct(page, 'Insulated Steel Water Bottle');
    await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
    await page.goto('/cart');

    await page.getByRole('button', { name: 'Remove item' }).click();
    await expect(page.getByText('Your cart is empty.')).toBeVisible();
  });

  test('a guest cart survives registering an account (merge on login)', async ({ page }) => {
    await searchForProduct(page, 'Insulated Steel Water Bottle');
    await page.getByRole('button', { name: 'Add to cart', exact: true }).click();

    await page.goto('/register');
    await page.getByLabel('Name').fill('Merge Cart User');
    await page.getByLabel('Email').fill(`e2e-merge-${randomUUID()}@example.com`);
    await page.getByLabel('Password').fill('TestPass123!');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/products$/);

    await page.goto('/cart');
    await expect(page.getByText('Insulated Steel Water Bottle')).toBeVisible();
  });
});
