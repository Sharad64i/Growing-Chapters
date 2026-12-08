import { describe, expect, it } from "vitest";

import { teacherCanAccessStudent } from "@/features/teachers/server/scope";

describe("teacherCanAccessStudent", () => {
  it("allows access to student in assigned class section", () => {
    const scope = { classSectionPairs: [{ classId: "c1", sectionId: "s1" }] };
    expect(teacherCanAccessStudent(scope, { class_id: "c1", section_id: "s1" })).toBe(true);
  });

  it("denies access to student in different section", () => {
    const scope = { classSectionPairs: [{ classId: "c1", sectionId: "s1" }] };
    expect(teacherCanAccessStudent(scope, { class_id: "c1", section_id: "s2" })).toBe(false);
  });

  it("allows access when teacher is assigned to whole class", () => {
    const scope = { classSectionPairs: [{ classId: "c1", sectionId: null }] };
    expect(teacherCanAccessStudent(scope, { class_id: "c1", section_id: "s9" })).toBe(true);
  });

  it("denies access to unassigned class", () => {
    const scope = { classSectionPairs: [{ classId: "c1", sectionId: null }] };
    expect(teacherCanAccessStudent(scope, { class_id: "c2", section_id: "s1" })).toBe(false);
  });

  it("denies access when student has no class", () => {
    const scope = { classSectionPairs: [{ classId: "c1", sectionId: null }] };
    expect(teacherCanAccessStudent(scope, { class_id: null, section_id: null })).toBe(false);
  });
});
