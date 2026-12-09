import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(!password, "Set E2E_DEMO_PASSWORD to run role portal tests against local Supabase.");

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

test.describe("role-based portals", () => {
  test("admin sees real dashboard and management links", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await expect(page.getByRole("heading", { name: /Welcome back,/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Manage students" })).toBeVisible();
    await expect(page.getByRole("link", { name: "School settings", exact: true })).toBeVisible();
  });

  test("teacher cannot access admin student management", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);
    await page.goto("/dashboard/administrator/students");
    await expect(page).toHaveURL(/\/dashboard\/teacher/);
  });

  test("student cannot access teacher portal", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/teacher/students");
    await expect(page).toHaveURL(/\/dashboard\/student/);
  });

  test("parent cannot access unlinked child by direct URL", async ({ page }) => {
    await signIn(page, "parent@nextchapter.test", /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/children/70000000-0000-4000-8000-000000000002");
    await expect(page.getByRole("heading", { name: "This page does not exist" })).toBeVisible();
  });
});
