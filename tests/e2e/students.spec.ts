import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(
  !password,
  "Set E2E_DEMO_PASSWORD to run student management tests against local Supabase.",
);

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("student directory", () => {
  test("administrators can search, open a profile and see academic history", async ({
    page,
  }) => {
    await signIn(page, "admin@nextchapter.test");
    await expect(page).toHaveURL(/\/dashboard\/administrator$/);

    await page.goto("/dashboard/administrator/students");
    await expect(page.getByText("Arjun Patel")).toBeVisible();
    await expect(page.getByText("Maya Sharma")).toBeVisible();

    await page.getByLabel("Search").fill("Arjun");
    await page.getByRole("button", { name: "Apply filters" }).click();

    await expect(page).toHaveURL(/search=Arjun/);
    await expect(page.getByText("Arjun Patel")).toBeVisible();
    await expect(page.getByText("Maya Sharma")).toHaveCount(0);

    await page.getByRole("link", { name: "Arjun Patel" }).click();

    await expect(page).toHaveURL(/\/dashboard\/administrator\/students\/.+/);
    await expect(
      page.getByRole("heading", { name: "Arjun Patel" }),
    ).toBeVisible();
    await expect(page.getByText("Rohan Patel", { exact: true })).toBeVisible();
    await expect(page.getByText("Academic history")).toBeVisible();
    await expect(page.getByText("Promoted")).toBeVisible();
    await expect(page.getByText("Documents", { exact: true })).toBeVisible();
  });

  test("administrators can create and archive a student", async ({ page }) => {
    const suffix = Date.now().toString().slice(-6);
    const firstName = "Test";
    const lastName = `Learner${suffix}`;

    await signIn(page, "admin@nextchapter.test");
    await expect(page).toHaveURL(/\/dashboard\/administrator$/);

    await page.goto("/dashboard/administrator/students/new");

    await page.getByLabel("First name").fill(firstName);
    await page.getByLabel("Last name").fill(lastName);
    await page.getByLabel("Admission number").fill(`E2E-${suffix}`);
    await page.getByLabel("Admission date").fill("2026-08-01");
    await page.getByLabel("Date of birth").fill("2012-05-06");
    await page.getByLabel("Gender").selectOption("female");
    await page.getByLabel("Class", { exact: true }).selectOption({
      label: "Class 6",
    });
    await page.getByLabel("Section").selectOption({ label: "Section A" });

    await page.getByRole("button", { name: "Create student" }).click();

    await expect(page).toHaveURL(/\/dashboard\/administrator\/students\/.+/);
    await expect(
      page.getByRole("heading", { name: `${firstName} ${lastName}` }),
    ).toBeVisible();
    await expect(page.getByText(`E2E-${suffix}`, { exact: true })).toBeVisible();
    await expect(page.getByText("Class 6 · A").first()).toBeVisible();

    page.on("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Archive student" }).click();

    await expect(page).toHaveURL(/\/dashboard\/administrator\/students$/);
    await page.goto("/dashboard/administrator/students");
    await expect(page.getByText(lastName)).toHaveCount(0);
  });

  test("teachers can read profiles but cannot edit them", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test");
    await expect(page).toHaveURL(/\/dashboard\/teacher$/);

    await page.goto("/dashboard/teacher/students");
    await expect(page.getByText("Maya Sharma")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Add student" }),
    ).toHaveCount(0);

    await page.getByRole("link", { name: "Maya Sharma" }).click();

    await expect(page).toHaveURL(/\/dashboard\/teacher\/students\/.+/);
    await expect(
      page.getByRole("heading", { name: "Maya Sharma" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Edit profile" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Add student" }),
    ).toHaveCount(0);
  });
});
