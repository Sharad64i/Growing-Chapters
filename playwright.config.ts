import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end checks run against the real local Supabase stack. The password is
 * read from the environment so no demo credential is committed:
 *
 *   $env:E2E_DEMO_PASSWORD="…"; npm run test:e2e
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000/sign-in",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
