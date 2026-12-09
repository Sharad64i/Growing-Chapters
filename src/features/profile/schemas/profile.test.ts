import { describe, expect, it } from "vitest";

import { accountProfileSchema } from "@/features/profile/schemas/profile";

describe("accountProfileSchema", () => {
  it("accepts a valid account profile", () => {
    const result = accountProfileSchema.safeParse({
      first_name: "Ada",
      last_name: "Lovelace",
      bio: "Mathematics teacher",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a missing first name", () => {
    const result = accountProfileSchema.safeParse({ first_name: " ", last_name: "Lovelace" });
    expect(result.success).toBe(false);
  });

  it("rejects an over-long bio", () => {
    const result = accountProfileSchema.safeParse({
      first_name: "Ada",
      last_name: "Lovelace",
      bio: "x".repeat(501),
    });
    expect(result.success).toBe(false);
  });
});
