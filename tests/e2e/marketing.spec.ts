import { expect, test } from "@playwright/test";

test.describe("marketing landing page", () => {
  test("serves the landing page at the root without redirecting", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1 }),
    ).toContainText("Every student has a next chapter.");
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(8);
  });

  test("links to sign in and explains role-based access", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("link", { name: "Sign in" }).first(),
    ).toHaveAttribute("href", "/sign-in");
    await expect(
      page.getByRole("link", { name: /workspace|preview/i }).first(),
    ).toHaveAttribute("href", /\/dashboard/);
    await expect(
      page.getByText("No public registration").first(),
    ).toBeVisible();
  });
});
