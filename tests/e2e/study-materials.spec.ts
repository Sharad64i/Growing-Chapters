import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(
  !password,
  "Set E2E_DEMO_PASSWORD to run study-material tests against local Supabase.",
);

const ADMIN = "admin@nextchapter.test";
const TEACHER = "teacher@nextchapter.test";
const STUDENT = "student@nextchapter.test";
const PARENT = "parent@nextchapter.test";

const adminList = "/dashboard/administrator/study-materials";
const publishedTitle = "E2E Published Note";
const draftTitle = "E2E Draft Note";
const documentTitle = "E2E Worksheet Document";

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

async function publishNote(
  page: Page,
  input: { title: string; description: string; publish: boolean },
) {
  await page.goto(`${adminList}/new`);
  await selectClassAndSection(page);
  await page.getByLabel("Material type").selectOption({ label: "Written note" });
  await page.getByLabel("Title").fill(input.title);
  await page.getByLabel("Description").fill(input.description);

  if (!input.publish) {
    await page.getByLabel("Publish to students and guardians now").uncheck();
  }

  await page.getByRole("button", { name: "Publish study material" }).click();
  await expect(page.getByText("Study material published.")).toBeVisible();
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

test.describe.serial("study material", () => {
  test("cleanup: remove stale E2E material", async ({ page }) => {
    await deleteE2eRows(page);
  });

  test("admin publishes a note and a draft for a class", async ({ page }) => {
    await signIn(page, ADMIN, /\/dashboard\/administrator$/);

    await publishNote(page, {
      title: publishedTitle,
      description: "Read chapter 4 before Monday.",
      publish: true,
    });

    await publishNote(page, {
      title: draftTitle,
      description: "Internal draft, not for students yet.",
      publish: false,
    });

    await page.goto(`${adminList}?search=E2E`);
    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toBeVisible();
    await expect(page.getByText("Published", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Draft", { exact: true }).first()).toBeVisible();
  });

  test("admin uploads a document and the signed download resolves", async ({
    page,
  }) => {
    await signIn(page, ADMIN, /\/dashboard\/administrator$/);
    await page.goto(`${adminList}/new`);
    await selectClassAndSection(page);
    await page.getByLabel("Material type").selectOption({ label: "Document" });
    await page.getByLabel("Title").fill(documentTitle);
    await page.locator("#field-file").setInputFiles({
      name: "e2e-worksheet.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Goal 7 study material download check."),
    });
    await page.getByRole("button", { name: "Publish study material" }).click();
    await expect(page.getByText("Study material published.")).toBeVisible();

    await page.goto(`${adminList}?search=${encodeURIComponent(documentTitle)}`);
    const downloadLink = page.getByRole("link", { name: "Download" }).first();
    await expect(downloadLink).toBeVisible();

    const href = await downloadLink.getAttribute("href");
    expect(href).toMatch(/\/files\/study-material\//);

    const response = await page.request.get(href!);
    expect(response.status()).toBe(200);
    expect((await response.body()).length).toBeGreaterThan(0);
  });

  test("student sees published material but not the draft", async ({ page }) => {
    await signIn(page, STUDENT, /\/dashboard\/student$/);
    await page.goto("/dashboard/student/study-materials");

    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(documentTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toHaveCount(0);
  });

  test("parent sees published material for the linked child only", async ({
    page,
  }) => {
    await signIn(page, PARENT, /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/study-materials");

    await expect(page.getByText("Maya Sharma").first()).toBeVisible();
    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(documentTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toHaveCount(0);
  });

  test("teacher sees published material for their class, not the admin draft", async ({
    page,
  }) => {
    await signIn(page, TEACHER, /\/dashboard\/teacher$/);
    await page.goto("/dashboard/teacher/study-materials");

    await expect(page.getByText(publishedTitle)).toBeVisible();
    await expect(page.getByText(documentTitle)).toBeVisible();
    await expect(page.getByText(draftTitle)).toHaveCount(0);
  });

  test("teacher cannot reach administrator study material", async ({ page }) => {
    await signIn(page, TEACHER, /\/dashboard\/teacher$/);
    await page.goto(adminList);
    await expect(page).toHaveURL(/\/dashboard\/teacher/);
  });

  test("download route returns 404 for an unknown material", async ({ page }) => {
    await signIn(page, ADMIN, /\/dashboard\/administrator$/);
    const response = await page.request.get(
      "/files/study-material/00000000-0000-4000-8000-000000000000",
    );
    expect(response.status()).toBe(404);
  });

  test("cleanup: remove the material created by this suite", async ({ page }) => {
    await deleteE2eRows(page);
  });
});
