import { defineConfig, devices } from '@playwright/test';

// The browser journeys, against the production build. The port is E2E-only, so a dev server
// on 7100 is never reused. The matrix below is written out in e2e/README.md, and
// scripts/qa-matrix.test.mjs fails when the two disagree.
const PORT = Number(process.env['E2E_PORT'] || 7110);

// Set E2E_BASE_URL to walk a deployed site instead: no local server is started.
const LIVE = process.env['E2E_BASE_URL'];

// smoke.spec.ts is the single-browser smoke, so only Chromium runs it.
const matrix = { testIgnore: 'smoke.spec.ts' };

export default defineConfig({
  testDir: './e2e',
  // Kept under node_modules so a run leaves nothing to ignore or clean up.
  outputDir: './node_modules/.cache/playwright-results',
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: LIVE || `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, ...matrix },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, ...matrix },
    { name: 'mobile-safari', use: { ...devices['iPhone 14'] }, ...matrix },
  ],
  webServer: LIVE
    ? undefined
    : {
        command: `npx ng serve --configuration production --host 127.0.0.1 --port ${PORT} --live-reload=false --hmr=false`,
        url: `http://127.0.0.1:${PORT}/`,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
