import { test, expect } from '../fixtures/authed';
import { searchForProduct } from '../fixtures/helpers';

test.describe('checkout', () => {
  test('places an order end to end and it shows up in order history', async ({
    authedPage: page,
  }) => {
    await searchForProduct(page, 'Insulated Steel Water Bottle');
    await page.getByRole('button', { name: 'Add to cart', exact: true }).click();

    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();

    await page.getByText('+ Add a new address').click();
    await page.getByLabel('Address line 1').fill('221B Baker Street');
    await page.getByLabel('City').fill('London');
    await page.getByLabel('State').fill('Greater London');
    await page.getByLabel('Postal code').fill('NW1 6XE');
    await page.getByLabel('Country').fill('United Kingdom');
    await page.getByRole('button', { name: 'Save address' }).click();

    await expect(page.getByRole('button', { name: 'Place order' })).toBeEnabled();
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]+$/);
    await expect(page.getByText('Insulated Steel Water Bottle')).toBeVisible();
    await expect(page.getByText('PENDING')).toBeVisible();
    const orderUrl = page.url();

    await page.goto('/orders');
    await expect(page.getByRole('heading', { name: 'Your Orders' })).toBeVisible();
    const orderId = orderUrl.split('/orders/')[1];
    await expect(
      page.getByRole('link', { name: new RegExp(`Order #${orderId.slice(0, 8)}`) }),
    ).toBeVisible();
  });

  test('an order can be cancelled from its detail page', async ({ authedPage: page }) => {
    await searchForProduct(page, 'Insulated Steel Water Bottle');
    await page.getByRole('button', { name: 'Add to cart', exact: true }).click();

    await page.goto('/checkout');
    await page.getByText('+ Add a new address').click();
    await page.getByLabel('Address line 1').fill('1 Infinite Loop');
    await page.getByLabel('City').fill('Cupertino');
    await page.getByLabel('State').fill('CA');
    await page.getByLabel('Postal code').fill('95014');
    await page.getByLabel('Country').fill('USA');
    await page.getByRole('button', { name: 'Save address' }).click();
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]+$/);
    await page.getByRole('button', { name: 'Cancel order' }).click();
    await expect(page.getByText('CANCELLED')).toBeVisible();
  });

  test('checkout is unreachable with an empty cart', async ({ authedPage: page }) => {
    await page.goto('/checkout');
    await expect(page.getByText('Your cart is empty.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Browse products' })).toBeVisible();
  });
});
