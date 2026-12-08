import { describe, expect, it } from "vitest";

import { guardianInviteSchema, guardianLinkSchema, guardianSchema, parentMessageSchema } from "@/features/parents/schemas/parent";

describe("guardianSchema", () => {
  it("accepts a valid guardian", () => {
    const result = guardianSchema.safeParse({ first_name: "Priya", last_name: "Sharma", email: "p@example.com", phone: "", occupation: "", address: "" });
    expect(result.success).toBe(true);
  });

  it("rejects missing first name", () => {
    const result = guardianSchema.safeParse({ first_name: "", last_name: "Sharma" });
    expect(result.success).toBe(false);
  });
});

describe("guardianInviteSchema", () => {
  it("requires a valid email", () => {
    const result = guardianInviteSchema.safeParse({ email: "bad", first_name: "P", last_name: "S" });
    expect(result.success).toBe(false);
  });
});

describe("guardianLinkSchema", () => {
  it("accepts a valid link", () => {
    const result = guardianLinkSchema.safeParse({ student_id: "70000000-0000-4000-8000-000000000001", relationship: "mother", is_primary: "on", is_emergency_contact: "on" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.is_primary).toBe(true);
  });
});

describe("parentMessageSchema", () => {
  it("rejects empty message", () => {
    const result = parentMessageSchema.safeParse({ subject: "Hi", body: "" });
    expect(result.success).toBe(false);
  });
});
