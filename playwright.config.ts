import { defineConfig, devices } from '@playwright/test';

/** Runs against the real API and database, so start both first (see the README). */
export default defineConfig({
  testDir: 'e2e',
  // The tests share one demo company, so they run one after the other.
  workers: 1,
  forbidOnly: !!process.env['CI'],
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: { command: 'npm start', url: 'http://localhost:4200', reuseExistingServer: true },
});
