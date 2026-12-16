import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests load the real, built extension (.output/chrome-mv3) into Chromium.
 * Job board traffic is intercepted and answered with local fixtures, so runs are
 * deterministic and never touch the live sites. Build first: `npm run build`.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 20_000,
  use: { trace: 'retain-on-failure' },
});
