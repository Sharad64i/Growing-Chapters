import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;
const examName = "E2E Unit Assessment";

test.skip(!password, "Set E2E_DEMO_PASSWORD to run examination tests against local Supabase.");

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

async function openAdminExams(page: Page) {
  await page.goto("/dashboard/administrator/examinations");
  await expect(
    page.getByRole("heading", { name: "Examinations", exact: true }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
}

async function openTestExam(page: Page) {
  await page.goto("/dashboard/administrator/examinations");
  await expect(
    page.getByRole("heading", { name: "Examinations", exact: true }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: examName }).first().click();
  await expect(
    page.getByRole("heading", { name: examName, exact: true }),
  ).toBeVisible();
}

async function fillExamCreateForm(
  page: Page,
  input: { name: string; start: string; end: string; publish?: boolean },
) {
  await page.getByLabel("Exam name").fill(input.name);
  await page.getByLabel("Exam type").selectOption({ label: "Unit test" });
  await page.getByLabel("Start date").fill(input.start);
  await page.getByLabel("End date").fill(input.end);
  await page.getByLabel("Description").fill("End-to-end assessment window.");

  const publish = page.getByLabel("Publish to students and guardians");
  if (input.publish) {
    await publish.check();
  } else {
    await publish.uncheck();
  }
}

async function fillPaperForm(
  page: Page,
  input: {
    className: string;
    section: string;
    subject: string;
    date: string;
    start: string;
    end: string;
    room: string;
    maxMarks?: string;
    passingMarks?: string;
  },
) {
  await page.getByLabel("Class").selectOption({ label: input.className });
  await expect(page.getByLabel("Section")).toContainText(input.section);
  await page.getByLabel("Section").selectOption({ label: input.section });
  await page.getByLabel("Subject").selectOption({ label: input.subject });
  await page.getByLabel("Paper date").fill(input.date);
  await page.getByLabel("Start time").fill(input.start);
  await page.getByLabel("End time").fill(input.end);
  await page.getByLabel("Room or hall").fill(input.room);
  await page.getByLabel("Maximum marks").fill(input.maxMarks ?? "100");
  await page.getByLabel("Passing marks").fill(input.passingMarks ?? "40");
}

async function deleteTestExam(page: Page) {
  await openAdminExams(page);

  page.on("dialog", (dialog) => dialog.accept());

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const row = page.getByRole("row").filter({ hasText: examName }).first();
    if ((await row.count()) === 0) return;
    await row.getByRole("button", { name: "Delete" }).click();
    await expect(
      page.getByRole("row").filter({ hasText: examName }),
    ).toHaveCount(0, { timeout: 30_000 });
  }
}

test.describe.serial("examinations", () => {
  test("admin creates a draft exam", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await openAdminExams(page);
    await deleteTestExam(page);

    await fillExamCreateForm(page, {
      name: examName,
      start: "2026-11-02",
      end: "2026-11-06",
    });

    await page.getByRole("button", { name: "Create exam" }).click();
    await expect(page.getByText("Exam draft created.")).toBeVisible();

    const row = page.getByRole("row").filter({ hasText: examName });
    await expect(row).toBeVisible();
    await expect(row).toContainText("Draft");
    await expect(row).toContainText("0");
  });

  test("admin adds papers and sees schedule conflict warnings", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await openTestExam(page);

    await fillPaperForm(page, {
      className: "8 · Class 8",
      section: "B",
      subject: "MAT · Mathematics",
      date: "2026-11-02",
      start: "09:00",
      end: "10:30",
      room: "E2E Hall",
    });
    await page.getByRole("button", { name: "Add exam paper" }).click();
    await expect(page.getByText("Exam paper added.")).toBeVisible();
    await expect(
      page.getByRole("table").filter({ hasText: "Mathematics" }).first(),
    ).toBeVisible();

    await fillPaperForm(page, {
      className: "8 · Class 8",
      section: "B",
      subject: "MAT · Mathematics",
      date: "2026-11-03",
      start: "11:00",
      end: "12:30",
      room: "E2E Hall 2",
    });
    await page.getByRole("button", { name: "Add exam paper" }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "already has a paper for that subject" }),
    ).toBeVisible();

    await fillPaperForm(page, {
      className: "8 · Class 8",
      section: "B",
      subject: "SCI · Science",
      date: "2026-11-02",
      start: "09:30",
      end: "10:45",
      room: "E2E Hall 3",
    });
    await page.getByRole("button", { name: "Add exam paper" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "already has a paper at" }),
    ).toBeVisible();

    await fillPaperForm(page, {
      className: "7 · Class 7",
      section: "A",
      subject: "SCI · Science",
      date: "2026-11-02",
      start: "09:00",
      end: "10:30",
      room: "E2E Hall",
    });
    await page.getByRole("button", { name: "Add exam paper" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "is already booked" }),
    ).toBeVisible();

    await fillPaperForm(page, {
      className: "8 · Class 8",
      section: "B",
      subject: "SCI · Science",
      date: "2026-11-10",
      start: "11:00",
      end: "12:00",
      room: "E2E Hall 4",
    });
    await page.getByRole("button", { name: "Add exam paper" }).click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Choose a paper date between" }),
    ).toBeVisible();

    await fillPaperForm(page, {
      className: "8 · Class 8",
      section: "B",
      subject: "SCI · Science",
      date: "2026-11-03",
      start: "11:00",
      end: "12:30",
      room: "E2E Hall 2",
      maxMarks: "50",
      passingMarks: "20",
    });
    await page.getByRole("button", { name: "Add exam paper" }).click();
    await expect(page.getByText("Exam paper added.")).toBeVisible();
    await expect(
      page.getByRole("table").filter({ hasText: "Science" }).first(),
    ).toBeVisible();
  });

  test("admin edits a paper in the exam timetable", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await openTestExam(page);
    await page.waitForLoadState("networkidle");

    const scienceRow = page.getByRole("row").filter({ hasText: "Science" }).first();
    await expect(scienceRow).toBeVisible();
    await scienceRow.getByRole("link", { name: "Edit" }).click();

    await expect(
      page.getByRole("heading", { name: "Edit exam paper" }),
    ).toBeVisible();
    await page.getByLabel("Room or hall").fill("E2E Hall 5");
    await page.getByLabel("Maximum marks").fill("60");
    await page.getByLabel("Passing marks").fill("24");
    await page.getByRole("button", { name: "Save exam paper" }).click();
    await expect(page.getByText("Exam paper updated.")).toBeVisible();

    await page.getByRole("link", { name: "Back to exam" }).click();
    await expect(
      page.getByRole("heading", { name: examName, exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const updatedRow = page
      .getByRole("row")
      .filter({ hasText: "Science" })
      .first();
    await expect(updatedRow).toContainText("E2E Hall 5");
    await expect(updatedRow).toContainText("60");
  });

  test("draft exam papers stay hidden from students", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/student/examinations");
    await expect(
      page.getByRole("heading", { name: "Examinations", exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("No exams scheduled")).toBeVisible();
    await expect(page.getByText(examName)).toHaveCount(0);
  });

  test("admin publishes the exam", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await openTestExam(page);
    await page.getByRole("button", { name: "Publish exam" }).click();
    await expect(page.getByText("Exam published.")).toBeVisible();
    await expect(page.getByText("Published", { exact: true }).first()).toBeVisible();
  });

  test("admin enters marks for the published exam", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await openTestExam(page);
    await page.waitForLoadState("networkidle");

    const mathRow = page
      .getByRole("row")
      .filter({ hasText: "Mathematics" })
      .first();
    await mathRow.getByRole("link", { name: "Enter marks" }).click();
    await page.waitForURL(/\/marks$/);
    await expect(
      page.getByRole("heading", { name: "Enter exam marks" }),
    ).toBeVisible();
    await page.getByLabel("Marks for Maya Sharma", { exact: true }).fill("72");
    await page.getByRole("button", { name: "Save marks" }).click();
    await expect(page.getByText("Marks saved.")).toBeVisible();

    await page.getByRole("link", { name: "Back to exam" }).click();
    await expect(
      page.getByRole("heading", { name: examName, exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const scienceRow = page
      .getByRole("row")
      .filter({ hasText: "Science" })
      .first();
    await scienceRow.getByRole("link", { name: "Enter marks" }).click();
    await page.waitForURL(/\/marks$/);
    const scienceForm = page
      .locator("form")
      .filter({ hasText: "Science · Class 8" });
    await expect(
      page.getByRole("heading", { name: "Enter exam marks" }),
    ).toBeVisible();
    await scienceForm
      .getByLabel("Marks for Maya Sharma", { exact: true })
      .fill("60");
    await scienceForm.getByRole("button", { name: "Save marks" }).click();
    await expect(scienceForm.getByText("Marks saved.")).toBeVisible();
  });

  test("teacher sees papers for their assigned class", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);
    await page.goto("/dashboard/teacher/examinations");
    await expect(
      page.getByRole("heading", { name: "Exam timetable" }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    await expect(page.getByText(examName).first()).toBeVisible();
    await expect(page.getByText("Mathematics").first()).toBeVisible();
    await expect(page.getByText("E2E Hall", { exact: true }).first()).toBeVisible();
  });

  test("teacher updates marks for an assigned paper", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);
    await page.goto("/dashboard/teacher/examinations");
    await expect(
      page.getByRole("heading", { name: "Exam timetable" }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    const mathRow = page
      .getByRole("row")
      .filter({ has: page.getByRole("link", { name: "Enter marks" }) })
      .filter({ hasText: "Mathematics" })
      .first();
    await mathRow.getByRole("link", { name: "Enter marks" }).click();
    await page.waitForURL(/\/marks$/);
    await expect(
      page.getByRole("heading", { name: "Enter exam marks" }),
    ).toBeVisible();
    await page.getByLabel("Marks for Maya Sharma", { exact: true }).fill("80");
    await page.getByRole("button", { name: "Save marks" }).click();
    await expect(page.getByText("Marks saved.")).toBeVisible();
  });

  test("student sees the published exam timetable", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/student/examinations");
    await expect(
      page.getByRole("heading", { name: "Examinations", exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    await expect(page.getByText(examName).first()).toBeVisible();
    await expect(page.getByText("Mathematics").first()).toBeVisible();
    await expect(page.getByText("E2E Hall", { exact: true }).first()).toBeVisible();
  });

  test("student sees published exam results", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/student/examinations");
    await expect(
      page.getByRole("heading", { name: "Examinations", exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("Exam results", { exact: true })).toBeVisible();
    await expect(page.getByText("80 / 100").first()).toBeVisible();
    await expect(page.getByText("60 / 60").first()).toBeVisible();
    await expect(page.getByText("140 / 160").first()).toBeVisible();
    await expect(page.getByText("A", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Pass").first()).toBeVisible();
  });

  test("parent sees the linked child's exam timetable", async ({ page }) => {
    await signIn(page, "parent@nextchapter.test", /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/examinations");
    await expect(
      page.getByRole("heading", { name: "Examinations", exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("Maya Sharma").first()).toBeVisible();
    await expect(page.getByText(examName).first()).toBeVisible();
    await expect(page.getByText("Mathematics").first()).toBeVisible();
    await expect(page.getByText("Exam results", { exact: true })).toBeVisible();
    await expect(page.getByText("140 / 160").first()).toBeVisible();
    await expect(page.getByText("A", { exact: true }).first()).toBeVisible();
  });

  test("teacher cannot reach admin examination management", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);
    await page.goto("/dashboard/administrator/examinations");
    await expect(page).toHaveURL(/\/dashboard\/teacher/);
  });

  test("student cannot reach admin examination management", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/administrator/examinations");
    await expect(page).toHaveURL(/\/dashboard\/student/);
  });

  test.afterAll(async ({ browser }) => {
    const page = await browser.newPage();
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await deleteTestExam(page);
    await page.close();
  });
});
