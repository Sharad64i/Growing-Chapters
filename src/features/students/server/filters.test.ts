import { describe, expect, it } from "vitest";

import { parseStudentFilters } from "@/features/students/server/filters";

describe("parseStudentFilters", () => {
  it("reads supported filters from the URL", () => {
    expect(
      parseStudentFilters({
        search: " maya ",
        classId: "class-1",
        sectionId: "section-1",
        status: "active",
        page: "3",
      }),
    ).toEqual({
      search: "maya",
      classId: "class-1",
      sectionId: "section-1",
      status: "active",
      page: 3,
    });
  });

  it("ignores unknown statuses and invalid pages", () => {
    expect(
      parseStudentFilters({ status: "banana", page: "-2" }),
    ).toEqual({
      search: undefined,
      classId: undefined,
      sectionId: undefined,
      status: undefined,
      page: 1,
    });
  });

  it("uses the first value when a parameter appears twice", () => {
    expect(parseStudentFilters({ search: ["maya", "arjun"] }).search).toBe(
      "maya",
    );
  });

  it("treats blank values as absent", () => {
    expect(parseStudentFilters({ search: "   " }).search).toBeUndefined();
  });
});
