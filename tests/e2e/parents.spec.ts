import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(!password, "Set E2E_DEMO_PASSWORD to run parent portal tests against local Supabase.");

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

test.describe("parent portal", () => {
  test("parent sees only their linked child and can open progress", async ({ page }) => {
    await signIn(page, "parent@nextchapter.test", /\/dashboard\/parent$/);

    await expect(page.getByText("Maya Sharma")).toBeVisible();
    await expect(page.getByText("Arjun Patel")).toHaveCount(0);

    await page.getByRole("link", { name: "Open" }).first().click();
    await expect(page).toHaveURL(/\/dashboard\/parent\/children\/.+/);
    await expect(page.getByRole("heading", { name: "Maya Sharma" })).toBeVisible();
    await expect(page.getByText("Attendance", { exact: true })).toBeVisible();
    await expect(page.getByText("Examination results & marks")).toBeVisible();
  });

  test("parent cannot access an unlinked child record", async ({ page }) => {
    await signIn(page, "parent@nextchapter.test", /\/dashboard\/parent$/);

    // Arjun Patel's seeded ID - not linked to Priya Sharma.
    await page.goto("/dashboard/parent/children/70000000-0000-4000-8000-000000000002");
    await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  });

  test("administrator can manage guardian records", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);

    await page.goto("/dashboard/administrator/parents");
    await expect(page.getByText("Priya Sharma")).toBeVisible();
    await expect(page.getByRole("link", { name: "Add guardian" })).toBeVisible();
  });
});
