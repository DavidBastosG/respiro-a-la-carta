import { defineConfig } from '@playwright/test';

// Browser tests of the built app (`npm run build` first), for what the unit tests can't reach: the shell and
// each game's board and input. The preview server serves `dist/` under the same path as the live site.
const url = 'http://localhost:4173/pwagames/';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: url,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    // A page under test should not be swapped for a cached copy, nor reload itself for an update.
    serviceWorkers: 'block',
    trace: 'off',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: !process.env.CI,
  },
});
