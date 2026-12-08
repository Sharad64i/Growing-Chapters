import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(
  !password,
  "Set E2E_DEMO_PASSWORD to run authentication tests against local Supabase.",
);

async function signIn(page: Page, email: string, secret = password!) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(secret);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("authentication", () => {
  test("anonymous visitors are redirected away from protected routes", async ({
    page,
  }) => {
    await page.goto("/dashboard/administrator");

    await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard%2Fadministrator/);
    await expect(
      page.getByRole("heading", { name: "Sign in to your workspace" }),
    ).toBeVisible();
  });

  test("wrong credentials fail without leaking whether the account exists", async ({
    page,
  }) => {
    await signIn(page, "admin@nextchapter.test", "not-the-right-password");

    await expect(page.getByText("Sign-in failed")).toBeVisible();
    await expect(
      page.getByText(
        "We could not sign you in. Check your email and password.",
      ),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("administrator lands on the administrator dashboard", async ({
    page,
  }) => {
    await signIn(page, "admin@nextchapter.test");

    await expect(page).toHaveURL(/\/dashboard\/administrator$/);
    await expect(page.getByText("Amara Okafor").first()).toBeVisible();
  });

  test("teacher lands on the teacher dashboard", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test");

    await expect(page).toHaveURL(/\/dashboard\/teacher$/);
    await expect(page.getByText("Daniel Mensah").first()).toBeVisible();
  });

  test("student lands on the student dashboard", async ({ page }) => {
    await signIn(page, "student@nextchapter.test");

    await expect(page).toHaveURL(/\/dashboard\/student$/);
  });

  test("parent lands on the parent dashboard", async ({ page }) => {
    await signIn(page, "parent@nextchapter.test");

    await expect(page).toHaveURL(/\/dashboard\/parent$/);
  });
});

test.describe("role-based access control", () => {
  test("a teacher cannot open the administrator dashboard", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test");
    await expect(page).toHaveURL(/\/dashboard\/teacher$/);

    await page.goto("/dashboard/administrator");

    await expect(page).toHaveURL(/\/dashboard\/teacher$/);
  });

  test("a student cannot open an administrator module", async ({ page }) => {
    await signIn(page, "student@nextchapter.test");
    await expect(page).toHaveURL(/\/dashboard\/student$/);

    await page.goto("/dashboard/administrator/students");

    await expect(page).toHaveURL(/\/dashboard\/student$/);
  });

  test("unknown role and module combinations return 404", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test");

    const unknownRole = await page.goto("/dashboard/astronaut/students");
    expect(unknownRole?.status()).toBe(404);

    const unknownModule = await page.goto(
      "/dashboard/administrator/teleportation",
    );
    expect(unknownModule?.status()).toBe(404);
  });
});

test.describe("access pending and sign-out", () => {
  test("a signed-in user without a role sees the access-pending screen", async ({
    page,
  }) => {
    await signIn(page, "pending@nextchapter.test");

    await expect(page).toHaveURL(/\/access-pending$/);
    await expect(
      page.getByRole("heading", { name: "Your access is awaiting approval" }),
    ).toBeVisible();
  });

  test("signing out ends the session and returns to sign-in", async ({
    page,
  }) => {
    await signIn(page, "admin@nextchapter.test");
    await expect(page).toHaveURL(/\/dashboard\/administrator$/);

    await page.getByRole("button", { name: "Open profile menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect(page).toHaveURL(/\/sign-in$/);

    await page.goto("/dashboard/administrator");
    await expect(page).toHaveURL(/\/sign-in\?next=/);
  });
});
