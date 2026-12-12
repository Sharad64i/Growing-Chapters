import { expect, test, type Page } from "@playwright/test";

const password = process.env.E2E_DEMO_PASSWORD;

test.skip(!password, "Set E2E_DEMO_PASSWORD to run timetable tests against local Supabase.");

async function signIn(page: Page, email: string, expectedPath: RegExp) {
  await page.goto("/sign-in");
  await page.getByLabel("School email").fill(email);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

async function fillEntryForm(
  page: Page,
  input: {
    day: string;
    period: string;
    start: string;
    end: string;
    room: string;
    subject?: string;
  },
) {
  await page.getByLabel("Class").selectOption({ label: "8 · Class 8" });
  await expect(page.getByLabel("Section")).toContainText("B");
  await page.getByLabel("Section").selectOption({ label: "B" });
  await page.getByLabel("Subject").selectOption({ label: input.subject ?? "MAT · Mathematics" });
  await page.getByLabel("Teacher").selectOption({ label: "Daniel Mensah" });
  await page.getByLabel("Day of week").selectOption({ label: input.day });
  await page.getByLabel("Period number").fill(input.period);
  await page.getByLabel("Start time").fill(input.start);
  await page.getByLabel("End time").fill(input.end);
  await page.getByLabel("Room").fill(input.room);
}

test.describe.serial("timetable management", () => {
  test("admin sees the seeded weekly timetable", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await page.goto("/dashboard/administrator/timetable");

    await expect(page.getByRole("heading", { name: "Timetable", exact: true })).toBeVisible();

    const table = page.getByRole("table").filter({ hasText: "Monday" }).first();
    await expect(table).toContainText("Mathematics");
    await expect(table).toContainText("Daniel Mensah");
    await expect(page.getByRole("cell", { name: "Monday" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Friday" })).toBeVisible();
  });

  test("admin creates a period and the database rejects a duplicate", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await page.goto("/dashboard/administrator/timetable");

    await fillEntryForm(page, {
      day: "Saturday",
      period: "1",
      start: "09:00",
      end: "09:45",
      room: "Room 8B",
    });
    await page.getByRole("button", { name: "Create timetable entry" }).click();
    await expect(page.getByText("Timetable entry created.")).toBeVisible();

    // Same class/section/day/period again: unique constraint backstop.
    await fillEntryForm(page, {
      day: "Saturday",
      period: "1",
      start: "11:00",
      end: "11:45",
      room: "Room 8B",
      subject: "SCI · Science",
    });
    await page.getByRole("button", { name: "Create timetable entry" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "already has a timetable entry" }),
    ).toBeVisible();
  });

  test("admin sees a clear teacher double-booking error", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await page.goto("/dashboard/administrator/timetable");

    await fillEntryForm(page, {
      day: "Saturday",
      period: "2",
      start: "09:15",
      end: "10:00",
      room: "Room 8C",
      subject: "SCI · Science",
    });
    await page.getByRole("button", { name: "Create timetable entry" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "The teacher is already scheduled in another period" }),
    ).toBeVisible();
  });

  test("teacher sees only their assigned timetable", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);
    await page.goto("/dashboard/teacher/timetable");

    await expect(page.getByRole("heading", { name: "My timetable" })).toBeVisible();
    await expect(page.getByRole("table").first()).toContainText("Mathematics");
    await expect(page.getByRole("table").first()).toContainText("Daniel Mensah");
    await expect(page.getByRole("table").first()).toContainText("09:00:00");
  });

  test("student sees their class timetable through enrolment", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/student/timetable");

    await expect(page.getByRole("heading", { name: "My timetable" })).toBeVisible();
    await expect(page.getByRole("table").first()).toContainText("Mathematics");
    await expect(page.getByRole("table").first()).toContainText("Room 8B");
  });

  test("parent sees the linked child's timetable", async ({ page }) => {
    await signIn(page, "parent@nextchapter.test", /\/dashboard\/parent$/);
    await page.goto("/dashboard/parent/timetable");

    await expect(page.getByRole("heading", { name: "Timetable" })).toBeVisible();
    await expect(page.getByText("Maya Sharma").first()).toBeVisible();
    await expect(page.getByRole("table").filter({ hasText: "Monday" }).first()).toContainText(
      "Mathematics",
    );
  });

  test("teacher cannot reach admin timetable management", async ({ page }) => {
    await signIn(page, "teacher@nextchapter.test", /\/dashboard\/teacher$/);
    await page.goto("/dashboard/administrator/timetable");
    await expect(page).toHaveURL(/\/dashboard\/teacher/);
  });

  test("student cannot reach the parent timetable", async ({ page }) => {
    await signIn(page, "student@nextchapter.test", /\/dashboard\/student$/);
    await page.goto("/dashboard/parent/timetable");
    await expect(page).toHaveURL(/\/dashboard\/student/);
  });

  test("cleanup: remove the periods created by this suite", async ({ page }) => {
    await signIn(page, "admin@nextchapter.test", /\/dashboard\/administrator$/);
    await page.goto("/dashboard/administrator/timetable");
    // PPR streams the timetable after the shell; wait for the seeded rows
    // before deciding whether any E2E period is still present.
    await page.waitForLoadState("networkidle");
    await expect(
      page.getByRole("row").filter({ hasText: "Monday" }).first(),
    ).toBeVisible();

    page.on("dialog", (dialog) => dialog.accept());

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const row = page.getByRole("row").filter({ hasText: "Saturday" }).first();
      if ((await row.count()) === 0) break;
      await row.getByRole("button", { name: "Delete" }).click();
      await expect(
        page.getByRole("row").filter({ hasText: "Saturday" }),
      ).toHaveCount(0, { timeout: 30_000 });
    }

    await expect(page.getByRole("row").filter({ hasText: "Saturday" })).toHaveCount(0);
  });
});
