import { defineConfig, devices } from '@playwright/test';

// The 2-page smoke (unwritten-ops projects/unwritten-co/specs/test-infrastructure-spec.md):
// one browser against the production build. The port is E2E-only, so a dev server
// on 7100 is never reused. qa-spec owns any cross-browser matrix; it extends this file.
const PORT = Number(process.env['E2E_PORT'] || 7110);

export default defineConfig({
  testDir: './e2e',
  // Kept under node_modules so a run leaves nothing to ignore or clean up.
  outputDir: './node_modules/.cache/playwright-results',
  forbidOnly: !!process.env['CI'],
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx ng serve --configuration production --host 127.0.0.1 --port ${PORT} --live-reload=false --hmr=false`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
