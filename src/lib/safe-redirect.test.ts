import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it("keeps internal paths", () => {
    expect(safeRedirectPath("/dashboard/teacher")).toBe("/dashboard/teacher");
    expect(safeRedirectPath("/dashboard/student?tab=progress")).toBe(
      "/dashboard/student?tab=progress",
    );
  });

  it("falls back when the value is missing", () => {
    expect(safeRedirectPath(null)).toBe("/dashboard/administrator");
    expect(safeRedirectPath(undefined)).toBe("/dashboard/administrator");
    expect(safeRedirectPath("")).toBe("/dashboard/administrator");
  });

  it("uses a custom fallback", () => {
    expect(safeRedirectPath(null, "/sign-in")).toBe("/sign-in");
    expect(safeRedirectPath("https://evil.example", "/sign-in")).toBe(
      "/sign-in",
    );
  });

  it("rejects absolute URLs", () => {
    expect(safeRedirectPath("https://evil.example")).toBe(
      "/dashboard/administrator",
    );
    expect(safeRedirectPath("javascript:alert(1)")).toBe(
      "/dashboard/administrator",
    );
  });

  it("rejects protocol-relative and backslash redirects", () => {
    expect(safeRedirectPath("//evil.example")).toBe("/dashboard/administrator");
    expect(safeRedirectPath("/\\evil.example")).toBe(
      "/dashboard/administrator",
    );
  });

  it("rejects control characters", () => {
    expect(safeRedirectPath("/dashboard\n/administrator")).toBe(
      "/dashboard/administrator",
    );
  });
});
