import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end checks run against the real local Supabase stack. The password is
 * read from the environment so no demo credential is committed:
 *
 *   $env:E2E_DEMO_PASSWORD="…"; npm run test:e2e
 *
 * `PLAYWRIGHT_PORT` lets the suite use another port when 3000 is already taken
 * on a developer machine; it defaults to the app's standard port.
 */
const port = process.env.PLAYWRIGHT_PORT ?? "3000";
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next dev -p ${port}`,
    url: `${baseURL}/sign-in`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
