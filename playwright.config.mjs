import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser/specs",
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  reporter: [["list"], ["json", { outputFile: "test-results/results.json" }]],
  use: { ...devices["Desktop Chrome"] },
});
