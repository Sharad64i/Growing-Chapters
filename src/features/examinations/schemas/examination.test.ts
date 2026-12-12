import { describe, expect, it } from "vitest";

import {
  examDateInRange,
  examSchema,
  examScheduleSchema,
} from "@/features/examinations/schemas/examination";

const examBase = {
  academic_year_id: "22222222-2222-4222-8222-222222222222",
  name: "Term 1 unit test",
  exam_type: "unit",
  description: "Short assessment covering the first two units.",
  starts_on: "2026-08-10",
  ends_on: "2026-08-14",
  publish: "on",
};

const scheduleBase = {
  class_id: "40000000-0000-4000-8000-000000000008",
  section_id: "679b0410-4b19-4ff9-a305-9ce659846922",
  subject_id: "60000000-0000-4000-8000-000000000002",
  exam_date: "2026-08-11",
  start_time: "09:00",
  end_time: "10:30",
  room: "Hall A",
  max_marks: "80",
  passing_marks: "32",
};

describe("examSchema", () => {
  it("accepts a well-formed exam", () => {
    const result = examSchema.safeParse(examBase);

    expect(result.success).toBe(true);
    expect(result.data?.publish).toBe(true);
  });

  it("treats an unchecked publish box as a draft", () => {
    const result = examSchema.safeParse({ ...examBase, publish: undefined });

    expect(result.success).toBe(true);
    expect(result.data?.publish).toBe(false);
  });

  it("treats a blank description as absent", () => {
    const result = examSchema.safeParse({ ...examBase, description: "  " });

    expect(result.success).toBe(true);
    expect(result.data?.description).toBeUndefined();
  });

  it("rejects an end date before the start date", () => {
    const result = examSchema.safeParse({
      ...examBase,
      starts_on: "2026-08-14",
      ends_on: "2026-08-10",
    });

    expect(result.success).toBe(false);
    expect(
      result.error?.issues.some((issue) =>
        issue.message.includes("end date must be on or after"),
      ),
    ).toBe(true);
  });

  it("rejects an unknown exam type", () => {
    expect(examSchema.safeParse({ ...examBase, exam_type: "quiz" }).success).toBe(
      false,
    );
  });

  it("rejects a name that is too short", () => {
    expect(examSchema.safeParse({ ...examBase, name: "A" }).success).toBe(false);
  });

  it("rejects malformed dates", () => {
    expect(
      examSchema.safeParse({ ...examBase, starts_on: "10/08/2026" }).success,
    ).toBe(false);
  });
});

describe("examScheduleSchema", () => {
  it("accepts a well-formed paper", () => {
    const result = examScheduleSchema.safeParse(scheduleBase);

    expect(result.success).toBe(true);
    expect(result.data?.max_marks).toBe(80);
    expect(result.data?.passing_marks).toBe(32);
  });

  it("allows a paper without a section or room", () => {
    const result = examScheduleSchema.safeParse({
      ...scheduleBase,
      section_id: "",
      room: "  ",
    });

    expect(result.success).toBe(true);
    expect(result.data?.section_id).toBeUndefined();
    expect(result.data?.room).toBeUndefined();
  });

  it("allows passing marks to be omitted", () => {
    const result = examScheduleSchema.safeParse({
      ...scheduleBase,
      passing_marks: "",
    });

    expect(result.success).toBe(true);
    expect(result.data?.passing_marks).toBeUndefined();
  });

  it("rejects passing marks above the maximum", () => {
    const result = examScheduleSchema.safeParse({
      ...scheduleBase,
      max_marks: "50",
      passing_marks: "60",
    });

    expect(result.success).toBe(false);
    expect(
      result.error?.issues.some((issue) =>
        issue.message.includes("cannot be higher than the maximum"),
      ),
    ).toBe(true);
  });

  it("rejects an end time that is not after the start time", () => {
    const result = examScheduleSchema.safeParse({
      ...scheduleBase,
      start_time: "10:00",
      end_time: "10:00",
    });

    expect(result.success).toBe(false);
  });

  it("rejects zero maximum marks", () => {
    expect(
      examScheduleSchema.safeParse({ ...scheduleBase, max_marks: "0" }).success,
    ).toBe(false);
  });

  it("rejects a paper date outside the exam window", () => {
    expect(examDateInRange("2026-08-09", "2026-08-10", "2026-08-14")).toBe(
      false,
    );
    expect(examDateInRange("2026-08-10", "2026-08-10", "2026-08-14")).toBe(
      true,
    );
    expect(examDateInRange("2026-08-15", "2026-08-10", "2026-08-14")).toBe(
      false,
    );
  });
});
