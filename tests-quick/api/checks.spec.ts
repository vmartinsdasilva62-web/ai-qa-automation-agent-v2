import { test, expect } from '@playwright/test';
import { loadConfig } from '../../src/core/config.mjs';
const cfg = loadConfig();
for (const [i, check] of (cfg.quick?.api ?? []).entries()) {
  test(`QUICK-API-${i+1} | ${check.name}`, async ({ request }) => {
    const response = await request.get(check.path, { maxRedirects: 0 });
    expect(response.status()).toBe(check.status);
    if (check.json !== undefined) expect(await response.json()).toEqual(check.json);
  });
}
