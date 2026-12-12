import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(
  !password,
  "Set E2E_DEMO_PASSWORD to run evaluation tests against local Supabase.",
);

const ADMIN = "admin@nextchapter.test";
const TEACHER = "teacher@nextchapter.test";
const STUDENT = "student@nextchapter.test";
const PARENT = "parent@nextchapter.test";

const adminList = "/dashboard/administrator/evaluations";
const sharedTitle = "E2E Evaluation Shared";
const staffOnlyTitle = "E2E Evaluation Staff only";
const editedTitle = "E2E Evaluation Edited";
const body = "E2E feedback: strong progress and clear next steps.";

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

async function deleteE2eRows(page: Page) {
  await signIn(page, ADMIN, /\/dashboard\/administrator$/);
  page.on("dialog", (dialog) => dialog.accept());

  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.goto(`${adminList}?search=E2E`);
    // PPR streams the dynamic list after the shell, so wait for the request
    // to settle before deciding there is nothing left to delete.
    await page.waitForLoadState("networkidle");
    const rows = page.getByRole("row").filter({ hasText: "E2E" });
    const remaining = await rows.count();
    if (remaining === 0) break;

    await rows.first().getByRole("button", { name: "Delete" }).click();
    await expect(
      page.getByRole("row").filter({ hasText: "E2E" }),
    ).toHaveCount(remaining - 1, { timeout: 30_000 });
  }
}

async function createEvaluation(
  page: Page,
  title: string,
  share: boolean,
) {
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Save evaluation" }) });

  await form
    .locator('select[name="student_id"]')
    .selectOption({ label: "Maya Sharma — Class 8 · B" });
  await form.getByLabel("Category").selectOption({ label: "Academic progress" });
  await form.getByLabel("Title").fill(title);
  await form.getByLabel("Feedback").fill(body);

  const shareBox = form.getByLabel("Share with the student and guardian");
  if (share) {
    await shareBox.check();
  } else {
    await shareBox.uncheck();
  }

  await form.getByRole("button", { name: "Save evaluation" }).click();
  await expect(page.getByText("Evaluation saved.")).toBeVisible();
}

test.describe.serial("evaluations", () => {
  test("cleanup: remove stale E2E evaluations", async ({ page }) => {
    await deleteE2eRows(page);
  });

  test("teacher records shared and staff-only evaluations", async ({ page }) => {
    await signIn(page, TEACHER, /\/dashboard\/teacher$/);
    await page.goto("/dashboard/teacher/evaluations");

    await expect(page.getByText("Record a new evaluation")).toBeVisible();
    await createEvaluation(page, sharedTitle, true);

    await page.reload();
    await createEvaluation(page, staffOnlyTitle, false);

    await page.reload();
    await expect(page.getByText(sharedTitle).first()).toBeVisible();
    await expect(page.getByText(staffOnlyTitle).first()).toBeVisible();
    await expect(
      page.getByText("Student & guardian", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("Staff only", { exact: true }).first()).toBeVisible();
  });

  test("student sees shared feedback but not staff-only notes", async ({
    page,
  }) => {
    await signIn(page, STUDENT, /\/dashboard\/student$/);
    await page.goto("/dashboard/student/evaluations");

    await expect(page.getByText(sharedTitle).first()).toBeVisible();
    await expect(page.getByText(body).first()).toBeVisible();
    await expect(page.getByText(staffOnlyTitle)).toHaveCount(0);
  });

  test("parent sees shared feedback but not staff-only notes", async ({
    page,
  }) => {
    await signIn(page, PARENT, /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/evaluations");

    await expect(page.getByText("Maya Sharma").first()).toBeVisible();
    await expect(page.getByText(sharedTitle).first()).toBeVisible();
    await expect(page.getByText(staffOnlyTitle)).toHaveCount(0);
  });

  test("admin edits the shared evaluation", async ({ page }) => {
    await signIn(page, ADMIN, /\/dashboard\/administrator$/);
    await page.goto(`${adminList}?search=E2E`);

    await expect(page.getByText(sharedTitle).first()).toBeVisible();
    await expect(page.getByText(staffOnlyTitle).first()).toBeVisible();

    await page
      .getByRole("row")
      .filter({ hasText: sharedTitle })
      .getByRole("link", { name: "Edit" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/administrator\/evaluations\/.+\/edit/);

    await page.getByLabel("Title").fill(editedTitle);
    await page
      .getByLabel("Feedback")
      .fill("E2E feedback updated by the school office.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Evaluation updated.")).toBeVisible();

    await page.goto(`${adminList}?search=E2E`);
    await expect(page.getByText(editedTitle).first()).toBeVisible();
    await expect(page.getByText(sharedTitle)).toHaveCount(0);
  });

  test("student sees the edited feedback", async ({ page }) => {
    await signIn(page, STUDENT, /\/dashboard\/student$/);
    await page.goto("/dashboard/student/evaluations");
    await expect(page.getByText(editedTitle).first()).toBeVisible();
    await expect(page.getByText(staffOnlyTitle)).toHaveCount(0);
  });

  test("parent sees the edited feedback", async ({ page }) => {
    await signIn(page, PARENT, /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/evaluations");
    await expect(page.getByText(editedTitle).first()).toBeVisible();
    await expect(page.getByText(staffOnlyTitle)).toHaveCount(0);
  });

  test("teacher cannot reach administrator evaluations", async ({ page }) => {
    await signIn(page, TEACHER, /\/dashboard\/teacher$/);
    await page.goto(adminList);
    await expect(page).toHaveURL(/\/dashboard\/teacher/);
  });

  test("cleanup: remove evaluations created by this suite", async ({ page }) => {
    await deleteE2eRows(page);
  });
});
