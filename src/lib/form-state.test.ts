import { describe, expect, it } from "vitest";

import { errorState, formValues, nullify } from "@/lib/form-state";
import { academicYearSchema } from "@/features/academics/schemas/academics";

describe("formValues", () => {
  it("collects fields and ignores action metadata", () => {
    const formData = new FormData();
    formData.set("name", "Class 6");
    formData.set("$ACTION_ID_123", "ignored");

    expect(formValues(formData)).toEqual({ name: "Class 6" });
  });
});

describe("nullify", () => {
  it("converts undefined optional values to null", () => {
    expect(nullify({ name: "Class 6", description: undefined })).toEqual({
      name: "Class 6",
      description: null,
    });
  });

  it("keeps falsey but defined values", () => {
    expect(nullify({ capacity: 0, room: "" })).toEqual({
      capacity: 0,
      room: "",
    });
  });
});

describe("errorState", () => {
  it("exposes field errors from a Zod failure", () => {
    const result = academicYearSchema.safeParse({
      name: "",
      start_date: "2026-04-01",
      end_date: "2026-03-01",
      status: "planned",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      const state = errorState(result.error);
      expect(state.status).toBe("error");
      expect(state.fieldErrors?.name).toBeDefined();
      expect(state.fieldErrors?.end_date).toBeDefined();
    }
  });

  it("accepts a plain message", () => {
    expect(errorState("No permission")).toMatchObject({
      status: "error",
      message: "No permission",
    });
  });
});
