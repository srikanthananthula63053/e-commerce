import { test, expect } from '@playwright/test';
import { searchForProduct } from '../fixtures/helpers';

test.describe('product browsing', () => {
  test('lists products on the catalog page', async ({ page }) => {
    await page.goto('/products');
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    // Listing defaults to newest-first — assert on the last-seeded product (guaranteed
    // page 1) rather than an arbitrary one, since seed order otherwise determines paging.
    await expect(
      page.getByRole('heading', { name: 'Never Let Me Go (Faber & Faber)' }),
    ).toBeVisible();
  });

  test('searching narrows the list to matching products', async ({ page }) => {
    await searchForProduct(page, 'Aurora 14 Ultrabook');
    await expect(page.getByRole('heading', { name: 'The Silent Orchard' })).not.toBeVisible();
  });

  test('filtering by category shows only that category’s products', async ({ page }) => {
    await page.goto('/products');
    await page.locator('select').first().selectOption({ label: 'Laptops' });

    await expect(page).toHaveURL(/category=laptops/);
    // Same newest-first paging caveat as above — pick a laptop from the later-seeded batch.
    await expect(page.getByRole('heading', { name: 'Google Chromebook Plus' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The Silent Orchard' })).not.toBeVisible();
  });

  test('opens a product detail page with name, price, and description', async ({ page }) => {
    await searchForProduct(page, 'Aurora 14 Ultrabook');
    await page.getByRole('heading', { name: 'Aurora 14 Ultrabook' }).click();

    await expect(page).toHaveURL(/\/products\/aurora-14-ultrabook/);
    await expect(page.getByRole('heading', { name: 'Aurora 14 Ultrabook' })).toBeVisible();
    await expect(page.getByText('$1099.00')).toBeVisible();
    await expect(page.getByText(/12-hour battery/)).toBeVisible();
  });

  test('a product with variants requires a selection before adding to cart', async ({ page }) => {
    await searchForProduct(page, 'Nova X5 Smartphone');
    await page.getByRole('heading', { name: 'Nova X5 Smartphone' }).click();

    // "Select an option" appears on both the Add-to-cart and Order buttons while no
    // variant is chosen — .first() picks the Add-to-cart one, which is what matters here.
    await expect(page.getByRole('button', { name: 'Select an option' }).first()).toBeVisible();
    await page.getByRole('button', { name: '128GB' }).click();
    await expect(page.getByRole('button', { name: 'Add to cart', exact: true })).toBeEnabled();
  });
});
