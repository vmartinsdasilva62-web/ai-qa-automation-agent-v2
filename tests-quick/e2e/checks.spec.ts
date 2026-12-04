import { test, expect } from '@playwright/test';
import { loadConfig } from '../../src/core/config.mjs';
const cfg = loadConfig();
for (const [i, check] of (cfg.quick?.pages ?? []).entries()) {
  test(`QUICK-E2E-${i+1} | ${check.name}`, async ({ page }) => {
    const origin = new URL(cfg.baseURL).origin;
    await page.route('**/*', async route => {
      if (route.request().isNavigationRequest() && new URL(route.request().url()).origin !== origin) await route.abort();
      else await route.continue();
    });
    await page.goto(check.path);
    await expect(page).toHaveTitle(check.title);
    if (check.heading) await expect(page.getByRole('heading', { name: check.heading, exact: true })).toBeVisible();
  });
}
