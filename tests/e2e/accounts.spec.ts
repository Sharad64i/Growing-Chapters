import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(!password, "Set E2E_DEMO_PASSWORD to run account tests against local Supabase.");

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

test.describe("account management", () => {
  test("school administrators see school accounts and invitations", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);

    await page.goto("/dashboard/administrator/administration");

    await expect(page.getByRole("heading", { name: "User management" })).toBeVisible();
    await expect(page.getByText("Accounts", { exact: true })).toBeVisible();
    await expect(page.getByText("Invitations", { exact: true })).toBeVisible();
    await expect(page.getByText("Daniel Mensah")).toBeVisible();
    await expect(page.getByText("Priya Sharma")).toBeVisible();
    // School admins cannot invite other school admins; only platform admins can.
    await expect(page.getByText("Invite school administrator")).toHaveCount(0);
  });

  test("teacher can view and update their account profile", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);

    await page.getByRole("link", { name: "My profile" }).click();
    await expect(page).toHaveURL(/\/dashboard\/teacher\/profile$/);
    await expect(page.getByRole("heading", { name: "My profile" })).toBeVisible();

    await page.getByLabel("About you").fill("Mathematics teacher at Northfield.");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Profile updated.")).toBeVisible();
  });
});
