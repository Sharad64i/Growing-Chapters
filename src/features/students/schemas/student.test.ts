import { describe, expect, it } from "vitest";

import {
  documentMetadataSchema,
  guardianSchema,
  studentSchema,
} from "@/features/students/schemas/student";

const validStudent = {
  first_name: "Maya",
  last_name: "Sharma",
  admission_number: "NIS-2026-0101",
  admission_date: "2026-08-01",
  date_of_birth: "2013-04-12",
  gender: "female",
  status: "active",
};

describe("studentSchema", () => {
  it("accepts a complete student record", () => {
    const result = studentSchema.safeParse({
      ...validStudent,
      email: "maya@example.com",
      phone: "+91 98450 11001",
      class_id: "40000000-0000-4000-8000-000000000008",
      section_id: "50000000-0000-4000-8000-000000000001",
    });

    expect(result.success).toBe(true);
  });

  it("normalises blank optional fields to undefined", () => {
    const result = studentSchema.safeParse({
      ...validStudent,
      email: "",
      phone: "",
      blood_group: "  ",
      address: "",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.email).toBeUndefined();
      expect(result.data.phone).toBeUndefined();
      expect(result.data.blood_group).toBeUndefined();
    }
  });

  it("rejects a missing name", () => {
    const result = studentSchema.safeParse({ ...validStudent, first_name: " " });

    expect(result.success).toBe(false);
  });

  it("rejects a date of birth in the future", () => {
    const result = studentSchema.safeParse({
      ...validStudent,
      date_of_birth: "2999-01-01",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a section without a class", () => {
    const result = studentSchema.safeParse({
      ...validStudent,
      section_id: "50000000-0000-4000-8000-000000000001",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["class_id"]);
    }
  });

  it("rejects an admission date before the date of birth", () => {
    const result = studentSchema.safeParse({
      ...validStudent,
      admission_date: "2010-01-01",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid email address", () => {
    const result = studentSchema.safeParse({
      ...validStudent,
      email: "not-an-email",
    });

    expect(result.success).toBe(false);
  });
});

describe("guardianSchema", () => {
  it("turns checked boxes into booleans", () => {
    const result = guardianSchema.safeParse({
      first_name: "Priya",
      last_name: "Sharma",
      relationship: "mother",
      email: "",
      phone: "",
      occupation: "",
      is_primary: "on",
      is_emergency_contact: "on",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.is_primary).toBe(true);
      expect(result.data.is_emergency_contact).toBe(true);
      expect(result.data.email).toBeUndefined();
    }
  });

  it("requires a relationship", () => {
    const result = guardianSchema.safeParse({
      first_name: "Priya",
      last_name: "Sharma",
      relationship: "cousin",
    });

    expect(result.success).toBe(false);
  });
});

describe("documentMetadataSchema", () => {
  it("accepts a known document type", () => {
    const result = documentMetadataSchema.safeParse({
      title: "Birth certificate",
      document_type: "birth_certificate",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an unknown document type", () => {
    const result = documentMetadataSchema.safeParse({
      title: "Unknown",
      document_type: "passport",
    });

    expect(result.success).toBe(false);
  });
});
