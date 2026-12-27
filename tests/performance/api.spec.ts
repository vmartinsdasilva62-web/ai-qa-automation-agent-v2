import { test, expect } from '@playwright/test';
import { loadConfig } from '../../src/core/config.mjs';

const cfg = loadConfig();
test('PERF-API-01 | health endpoint p95 stays within the configured smoke threshold', async ({ request }) => {
  const durations: number[] = [];
  for (let i = 0; i < cfg.performance.apiIterations; i++) {
    const started = performance.now();
    const response = await request.get('/health');
    durations.push(performance.now() - started);
    expect(response.status()).toBe(200);
  }
  durations.sort((a, b) => a - b);
  const p95 = durations[Math.ceil(durations.length * 0.95) - 1];
  expect(p95).toBeLessThanOrEqual(cfg.performance.maxApiP95Ms);
});
