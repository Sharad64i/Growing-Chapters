import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(
  !password,
  "Set E2E_DEMO_PASSWORD to run homework tests against local Supabase.",
);

const ADMIN = "admin@nextchapter.test";
const TEACHER = "teacher@nextchapter.test";
const STUDENT = "student@nextchapter.test";
const PARENT = "parent@nextchapter.test";

const adminList = "/dashboard/administrator/homework";
const publishedTitle = "E2E Homework Published";
const draftTitle = "E2E Homework Draft";
const submissionText = "E2E student answer";
const feedbackText = "E2E feedback: well done.";

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

async function selectClassAndSection(page: Page) {
  await page.getByLabel("Class").selectOption({ label: "8 · Class 8" });
  await expect(page.getByLabel("Section")).toContainText("B");
  await page.getByLabel("Section").selectOption({ label: "B" });
}

async function deleteE2eRows(page: Page) {
  await signIn(page, ADMIN, /\/dashboard\/administrator$/);
  page.on("dialog", (dialog) => dialog.accept());

  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.goto(`${adminList}?search=E2E`);
    // PPR streams the dynamic list after the shell; wait for it before counting.
    await page.waitForLoadState("networkidle");
    const rows = page.getByRole("row").filter({ hasText: "E2E" });
    const remaining = await rows.count();
    if (remaining === 0) break;

    await rows.first().getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("row").filter({ hasText: "E2E" })).toHaveCount(
      remaining - 1,
      { timeout: 30_000 },
    );
  }
}

test.describe.serial("homework", () => {
  test("cleanup: remove stale E2E homework", async ({ page }) => {
    await deleteE2eRows(page);
  });

  test("admin publishes homework with an attachment and a draft", async ({ page }) => {
    await signIn(page, ADMIN, /\/dashboard\/administrator$/);

    await page.goto(`${adminList}/new`);
    await selectClassAndSection(page);
    await page.getByLabel("Subject").selectOption({ label: "MAT · Mathematics" });
    await page.getByLabel("Title").fill(publishedTitle);
    await page
      .getByLabel("Instructions")
      .fill("Complete the fractions worksheet and show your working.");
    await page.getByLabel("Due date").fill("2026-12-20T17:00");
    await page.locator("#field-file").setInputFiles({
      name: "e2e-homework.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("E2E homework attachment."),
    });
    await page.getByRole("button", { name: "Publish homework" }).click();
    await expect(page.getByText("Homework saved.")).toBeVisible();

    await page.goto(`${adminList}/new`);
    await selectClassAndSection(page);
    await page.getByLabel("Title").fill(draftTitle);
    await page.getByLabel("Instructions").fill("Internal draft homework.");
    await page.getByLabel("Publish to students and guardians now").uncheck();
    await page.getByRole("button", { name: "Publish homework" }).click();
    await expect(page.getByText("Homework saved.")).toBeVisible();

    await page.goto(`${adminList}?search=E2E`);
    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toBeVisible();
    await expect(page.getByText("Published", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Draft", { exact: true }).first()).toBeVisible();

    const row = page.getByRole("row").filter({ hasText: publishedTitle });
    const href = await row.getByRole("link", { name: "Attachment" }).getAttribute("href");
    expect(href).toMatch(/\/files\/homework\//);
    const response = await page.request.get(href!);
    expect(response.status()).toBe(200);
    expect((await response.body()).length).toBeGreaterThan(0);
  });

  test("student sees published homework, not the draft, and submits work", async ({
    page,
  }) => {
    await signIn(page, STUDENT, /\/dashboard\/student$/);
    await page.goto("/dashboard/student/homework");

    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toHaveCount(0);

    await page
      .getByRole("row")
      .filter({ hasText: publishedTitle })
      .getByRole("link", { name: "Open" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/student\/homework\//);

    await page.getByLabel("Your answer").fill(submissionText);
    await page.locator("#field-file").setInputFiles({
      name: "e2e-answer.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("E2E student attachment."),
    });
    await page.getByRole("button", { name: "Submit homework" }).click();
    await expect(page.getByText("Homework submitted.")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "Update submission" })).toBeVisible();
    await expect(page.getByText(/You submitted on/)).toBeVisible();
  });

  test("teacher reviews the submission with feedback", async ({ page }) => {
    await signIn(page, TEACHER, /\/dashboard\/teacher$/);
    await page.goto("/dashboard/teacher/homework");

    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toHaveCount(0);

    await page
      .getByRole("row")
      .filter({ hasText: publishedTitle })
      .getByRole("link", { name: "Submissions" })
      .click();
    await expect(page).toHaveURL(/\/dashboard\/teacher\/homework\//);

    await expect(page.getByText("Maya Sharma").first()).toBeVisible();
    await expect(page.getByText(submissionText)).toBeVisible();

    const workHref = await page
      .getByRole("link", { name: /e2e-answer/ })
      .getAttribute("href");
    expect(workHref).toMatch(/\/files\/homework-submission\//);
    const workResponse = await page.request.get(workHref!);
    expect(workResponse.status()).toBe(200);

    await page.getByLabel(/Feedback for/).fill(feedbackText);
    await page.getByRole("button", { name: "Save feedback" }).click();
    await expect(page.getByText("Feedback saved.")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Reviewed", { exact: true }).first()).toBeVisible();
    await expect(page.getByLabel(/Feedback for/)).toHaveValue(feedbackText);
  });

  test("parent sees the reviewed submission and feedback", async ({ page }) => {
    await signIn(page, PARENT, /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/homework");

    await expect(page.getByText("Maya Sharma").first()).toBeVisible();
    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toHaveCount(0);
    await expect(page.getByText("Reviewed", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(feedbackText)).toBeVisible();
  });

  test("student sees the published feedback and cannot resubmit", async ({ page }) => {
    await signIn(page, STUDENT, /\/dashboard\/student$/);
    await page.goto("/dashboard/student/homework");
    await page
      .getByRole("row")
      .filter({ hasText: publishedTitle })
      .getByRole("link", { name: "Open" })
      .click();

    await expect(page.getByText(feedbackText)).toBeVisible();
    await expect(page.getByRole("button", { name: "Submit homework" })).toHaveCount(0);
  });

  test("teacher cannot reach administrator homework", async ({ page }) => {
    await signIn(page, TEACHER, /\/dashboard\/teacher$/);
    await page.goto(adminList);
    await expect(page).toHaveURL(/\/dashboard\/teacher/);
  });

  test("homework download returns 404 for an unknown id", async ({ page }) => {
    await signIn(page, ADMIN, /\/dashboard\/administrator$/);
    const response = await page.request.get(
      "/files/homework/00000000-0000-4000-8000-000000000000",
    );
    expect(response.status()).toBe(404);
  });

  test("cleanup: remove the homework created by this suite", async ({ page }) => {
    await deleteE2eRows(page);
  });
});
