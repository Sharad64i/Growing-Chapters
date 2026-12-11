import { describe, expect, it } from "vitest";

import {
  homeworkSchema,
  homeworkSubmissionSchema,
  parseHomeworkFilters,
  submissionReviewSchema,
} from "@/features/homework/schemas/homework";

const base = {
  academic_year_id: "22222222-2222-4222-8222-222222222222",
  class_id: "40000000-0000-4000-8000-000000000008",
  section_id: "679b0410-4b19-4ff9-a305-9ce659846922",
  subject_id: "60000000-0000-4000-8000-000000000002",
  title: "Fractions worksheet",
  description: "Complete questions 1 to 10.",
  due_at: "2026-12-20T17:00",
  publish: "on",
};

describe("homeworkSchema", () => {
  it("accepts a well-formed homework", () => {
    const result = homeworkSchema.safeParse(base);

    expect(result.success).toBe(true);
    expect(result.data?.publish).toBe(true);
    expect(result.data?.section_id).toBe(base.section_id);
  });

  it("treats blank optional references and due date as absent", () => {
    const result = homeworkSchema.safeParse({
      ...base,
      section_id: "  ",
      subject_id: "",
      due_at: "",
    });

    expect(result.success).toBe(true);
    expect(result.data?.section_id).toBeUndefined();
    expect(result.data?.subject_id).toBeUndefined();
    expect(result.data?.due_at).toBeUndefined();
  });

  it("normalises an unchecked publish checkbox to false", () => {
    const result = homeworkSchema.safeParse({ ...base, publish: undefined });

    expect(result.success).toBe(true);
    expect(result.data?.publish).toBe(false);
  });

  it("requires a title and instructions", () => {
    expect(homeworkSchema.safeParse({ ...base, title: "" }).success).toBe(false);
    expect(
      homeworkSchema.safeParse({ ...base, description: "ok" }).success,
    ).toBe(false);
  });

  it("rejects an unparseable due date", () => {
    const result = homeworkSchema.safeParse({ ...base, due_at: "not-a-date" });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose a valid due date");
  });

  it("rejects non-uuid references", () => {
    expect(
      homeworkSchema.safeParse({ ...base, class_id: "class-8" }).success,
    ).toBe(false);
  });
});

describe("parseHomeworkFilters", () => {
  it("keeps valid filters and drops blanks", () => {
    const filters = parseHomeworkFilters({
      class_id: base.class_id,
      search: "  fractions ",
      subject_id: "",
    });

    expect(filters.class_id).toBe(base.class_id);
    expect(filters.search).toBe("fractions");
    expect(filters.subject_id).toBeUndefined();
  });

  it("returns empty filters for invalid input", () => {
    expect(parseHomeworkFilters({ class_id: "nope" })).toEqual({});
  });
});

describe("homeworkSubmissionSchema", () => {
  it("accepts blank content so a file-only submission is possible", () => {
    const result = homeworkSubmissionSchema.safeParse({ content: "   " });

    expect(result.success).toBe(true);
    expect(result.data?.content).toBeUndefined();
  });

  it("accepts written content", () => {
    const result = homeworkSubmissionSchema.safeParse({
      content: "My answer.",
    });

    expect(result.success).toBe(true);
    expect(result.data?.content).toBe("My answer.");
  });
});

describe("submissionReviewSchema", () => {
  it("requires feedback", () => {
    expect(submissionReviewSchema.safeParse({ feedback: "   " }).success).toBe(
      false,
    );
  });

  it("accepts feedback", () => {
    expect(
      submissionReviewSchema.safeParse({ feedback: "Good work." }).success,
    ).toBe(true);
  });
});
