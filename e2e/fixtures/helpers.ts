import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

// Searches the catalog and waits for the result to actually narrow to the named product
// before returning. Without the wait, callers that immediately click an ambiguous button
// like "Add to cart" race the still-unfiltered list (12+ matches) against the debounced
// re-fetch, hitting Playwright's strict-mode violation instead of the intended product.
export async function searchForProduct(page: Page, productName: string): Promise<void> {
  await page.goto('/products');
  const search = page.getByPlaceholder('Search products…');
  await search.fill(productName);
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: productName, exact: true })).toBeVisible();
}
