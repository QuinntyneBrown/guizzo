import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser/specs',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'] },
});
