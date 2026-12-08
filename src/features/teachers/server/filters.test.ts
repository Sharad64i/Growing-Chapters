import { describe, expect, it } from "vitest";

import { parseTeacherFilters } from "@/features/teachers/server/filters";

describe("parseTeacherFilters", () => {
  it("reads supported filters from the URL", () => {
    expect(
      parseTeacherFilters({
        search: " daniel ",
        status: "active",
        page: "2",
      }),
    ).toEqual({
      search: "daniel",
      status: "active",
      page: 2,
    });
  });

  it("ignores unknown statuses and invalid pages", () => {
    expect(parseTeacherFilters({ status: "banana", page: "-1" })).toEqual({
      search: undefined,
      status: undefined,
      page: 1,
    });
  });

  it("treats blank values as absent", () => {
    expect(parseTeacherFilters({ search: "   " }).search).toBeUndefined();
  });
});
