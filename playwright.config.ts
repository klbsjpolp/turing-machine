import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/turing-machine/';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // For machines that already have a Chromium, instead of `playwright install`
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  // The production build, to catch paths that only work outside /turing-machine/
  webServer: {
    command: 'pnpm exec vite build && pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
    env: { NODE_ENV: 'production' },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
});
