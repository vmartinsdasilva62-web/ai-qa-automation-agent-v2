import { defineConfig, devices } from '@playwright/test';
import { loadConfig } from './src/core/config.mjs';
const cfg = loadConfig();
export default defineConfig({
  testDir: cfg.testDir,
  timeout: 30_000, expect: { timeout: 5_000 }, fullyParallel: cfg.target === 'demo',
  workers: cfg.target === 'demo' ? (process.env.CI ? 2 : 3) : 1,
  retries: 0, forbidOnly: true,
  outputDir: `${cfg.reportDir}/evidence`,
  reporter: [['list'], ['json', { outputFile: `${cfg.reportDir}/results.json` }], ['html', { outputFolder: `${cfg.reportDir}/html`, open: 'never' }]],
  use: { baseURL: cfg.baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure' },
  projects: cfg.suites.map((name: string) => ({ name, testMatch: `**/${name}/**/*.spec.ts`, ...(name === 'e2e' ? { use: { ...devices['Desktop Chrome'] } } : {}) })),
  ...(cfg.startDemo ? { webServer: { command: 'node src/demo/server.mjs', url: 'http://127.0.0.1:4173/health', reuseExistingServer: false, timeout: 20_000 } } : {}),
});
