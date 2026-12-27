import { defineConfig, devices } from '@playwright/test';
import { loadConfig } from './src/core/config.mjs';
const cfg = loadConfig();
const browsers = cfg.browsers ?? ['chromium'];
const browserDevices = {chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari'} as const;
const projects = cfg.suites.flatMap((name: string) => name === 'e2e'
  ? browsers.map((browser: keyof typeof browserDevices) => ({
      name: browsers.length === 1 ? name : `${name}-${browser}`,
      testMatch: `**/${name}/**/*.spec.ts`,
      use: {...devices[browserDevices[browser]]},
    }))
  : [{name, testMatch: `**/${name}/**/*.spec.ts` }]);
export default defineConfig({
  testDir: cfg.testDir,
  timeout: 30_000, expect: { timeout: 5_000 }, fullyParallel: cfg.target === 'demo',
  workers: cfg.target === 'demo' ? (process.env.CI ? 2 : 3) : 1,
  retries: 0, forbidOnly: true,
  outputDir: `${cfg.reportDir}/evidence`,
  reporter: [['list'], ['json', { outputFile: `${cfg.reportDir}/results.json` }], ['html', { outputFolder: `${cfg.reportDir}/html`, open: 'never' }]],
  use: { baseURL: cfg.baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure' },
  projects,
  ...(cfg.startDemo && process.env.QA_MANAGED_SERVER !== '1' ? { webServer: { command: 'node src/demo/server.mjs', url: 'http://127.0.0.1:4173/health', reuseExistingServer: false, timeout: 20_000, env: process.env.NODE_V8_COVERAGE ? {NODE_V8_COVERAGE: process.env.NODE_V8_COVERAGE} : {} } } : {}),
});
