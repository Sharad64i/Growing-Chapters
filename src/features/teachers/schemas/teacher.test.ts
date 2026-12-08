import { describe, expect, it } from "vitest";

import {
  teacherClassAssignmentSchema,
  teacherInviteSchema,
  teacherSchema,
  teacherSubjectAssignmentSchema,
} from "@/features/teachers/schemas/teacher";

describe("teacherSchema", () => {
  it("accepts a complete teacher record", () => {
    const result = teacherSchema.safeParse({
      first_name: "Daniel",
      last_name: "Mensah",
      employee_number: "NIS-T-014",
      joined_on: "2021-06-01",
      email: "daniel@example.com",
      phone: "+91 90000 00002",
      qualification: "MSc Mathematics",
      specialization: "Mathematics",
      status: "active",
    });

    expect(result.success).toBe(true);
  });

  it("normalises blank optional fields", () => {
    const result = teacherSchema.safeParse({
      first_name: "Daniel",
      last_name: "Mensah",
      employee_number: "NIS-T-014",
      joined_on: "2021-06-01",
      email: "",
      phone: "",
      qualification: "",
      specialization: "",
      status: "active",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBeUndefined();
      expect(result.data.phone).toBeUndefined();
    }
  });

  it("rejects a missing employee number", () => {
    const result = teacherSchema.safeParse({
      first_name: "Daniel",
      last_name: "Mensah",
      employee_number: "",
      joined_on: "2021-06-01",
      status: "active",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid status", () => {
    const result = teacherSchema.safeParse({
      first_name: "Daniel",
      last_name: "Mensah",
      employee_number: "NIS-T-014",
      joined_on: "2021-06-01",
      status: "retired",
    });

    expect(result.success).toBe(false);
  });
});

describe("teacherInviteSchema", () => {
  it("requires a valid email", () => {
    const result = teacherInviteSchema.safeParse({
      email: "not-an-email",
      first_name: "Daniel",
      last_name: "Mensah",
    });

    expect(result.success).toBe(false);
  });
});

describe("assignment schemas", () => {
  it("accepts a subject assignment", () => {
    const result = teacherSubjectAssignmentSchema.safeParse({
      subject_id: "60000000-0000-4000-8000-000000000001",
      academic_year_id: "22222222-2222-4222-8222-222222222222",
    });

    expect(result.success).toBe(true);
  });

  it("accepts a class teacher assignment without a section", () => {
    const result = teacherClassAssignmentSchema.safeParse({
      class_id: "40000000-0000-4000-8000-000000000008",
      section_id: "",
      subject_id: "",
      is_class_teacher: "true",
      academic_year_id: "22222222-2222-4222-8222-222222222222",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.section_id).toBeUndefined();
      expect(result.data.is_class_teacher).toBe(true);
    }
  });

  it("accepts a subject-teaching assignment for a class", () => {
    const result = teacherClassAssignmentSchema.safeParse({
      class_id: "40000000-0000-4000-8000-000000000008",
      section_id: "50000000-0000-4000-8000-000000000008",
      subject_id: "60000000-0000-4000-8000-000000000001",
      is_class_teacher: "false",
      academic_year_id: "22222222-2222-4222-8222-222222222222",
    });

    expect(result.success).toBe(true);
  });

  it("rejects class assignment with neither subject nor class-teacher flag", () => {
    const result = teacherClassAssignmentSchema.safeParse({
      class_id: "40000000-0000-4000-8000-000000000008",
      section_id: "",
      subject_id: "",
      is_class_teacher: "false",
      academic_year_id: "22222222-2222-4222-8222-222222222222",
    });

    expect(result.success).toBe(false);
  });
});
