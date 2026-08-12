import { test, expect } from '../fixtures/authed';
import { searchForProduct } from '../fixtures/helpers';

test.describe('wishlist', () => {
  test('adding a product from the catalog shows it on the wishlist page', async ({
    authedPage: page,
  }) => {
    await searchForProduct(page, 'The Silent Orchard');
    await page.getByRole('button', { name: 'Add to wishlist' }).click();

    await page.goto('/wishlist');
    await expect(page.getByText('The Silent Orchard')).toBeVisible();
  });

  test('moving a wishlist item to the cart removes it from the wishlist', async ({
    authedPage: page,
  }) => {
    await searchForProduct(page, 'The Silent Orchard');
    await page.getByRole('button', { name: 'Add to wishlist' }).click();

    await page.goto('/wishlist');
    await page.getByRole('button', { name: 'Move to cart' }).click();
    await expect(page.getByText('Your wishlist is empty.')).toBeVisible();

    await page.goto('/cart');
    await expect(page.getByText('The Silent Orchard')).toBeVisible();
  });

  test('removing a wishlist item directly empties the list', async ({ authedPage: page }) => {
    await searchForProduct(page, 'The Silent Orchard');
    await page.getByRole('button', { name: 'Add to wishlist' }).click();

    await page.goto('/wishlist');
    await page.getByRole('button', { name: 'Remove from wishlist' }).click();
    await expect(page.getByText('Your wishlist is empty.')).toBeVisible();
  });
});
