import { describe, expect, it } from "vitest";

import {
  evaluationSchema,
  parseEvaluationFilters,
} from "@/features/evaluations/schemas/evaluation";

const base = {
  student_id: "70000000-0000-4000-8000-000000000001",
  category: "academic",
  title: "Strong progress in fractions",
  body: "Maya can now add and subtract fractions confidently.",
  visible_to_parent: "on",
};

describe("evaluationSchema", () => {
  it("accepts a well-formed evaluation", () => {
    const result = evaluationSchema.safeParse(base);

    expect(result.success).toBe(true);
    expect(result.data?.visible_to_parent).toBe(true);
    expect(result.data?.category).toBe("academic");
  });

  it("normalises an unchecked visibility checkbox to false", () => {
    const result = evaluationSchema.safeParse({
      ...base,
      visible_to_parent: undefined,
    });

    expect(result.success).toBe(true);
    expect(result.data?.visible_to_parent).toBe(false);
  });

  it("rejects categories reserved for Goal 16", () => {
    const result = evaluationSchema.safeParse({
      ...base,
      category: "behaviour",
    });

    expect(result.success).toBe(false);
  });

  it("requires a title and a sentence of feedback", () => {
    expect(evaluationSchema.safeParse({ ...base, title: "" }).success).toBe(
      false,
    );
    expect(
      evaluationSchema.safeParse({ ...base, body: "too short" }).success,
    ).toBe(false);
  });

  it("rejects a non-uuid student reference", () => {
    expect(
      evaluationSchema.safeParse({ ...base, student_id: "maya" }).success,
    ).toBe(false);
  });
});

describe("parseEvaluationFilters", () => {
  it("keeps valid filters and drops blanks", () => {
    const filters = parseEvaluationFilters({
      class_id: "40000000-0000-4000-8000-000000000008",
      search: "  Maya ",
      category: "academic",
      section_id: "",
    });

    expect(filters.class_id).toBe("40000000-0000-4000-8000-000000000008");
    expect(filters.search).toBe("Maya");
    expect(filters.category).toBe("academic");
    expect(filters.section_id).toBeUndefined();
  });

  it("allows filtering legacy behaviour records", () => {
    const filters = parseEvaluationFilters({ category: "behaviour" });

    expect(filters.category).toBe("behaviour");
  });

  it("returns empty filters for invalid input", () => {
    expect(parseEvaluationFilters({ class_id: "nope" })).toEqual({});
  });
});
