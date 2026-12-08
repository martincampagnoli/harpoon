import { expect, test } from '@playwright/test';

// Placeholder until the full ingest → score → apply flow (Phase 4).
test('signed-out visitors land on the sign-in page', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.locator('h1')).toContainText('Locate the roles worth it');
});
