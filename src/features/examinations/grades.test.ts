import { describe, expect, it } from "vitest";

import {
  gradeForPercentage,
  percentageOf,
  resultStatus,
} from "@/features/examinations/grades";
import { examMarkEntrySchema } from "@/features/examinations/schemas/exam-mark";

const studentId = "70000000-0000-4000-8000-000000000001";

const entryBase = {
  student_id: studentId,
  marks_obtained: "72",
  is_absent: "",
  remarks: "",
};

describe("grade helpers", () => {
  it("rounds percentages to one decimal", () => {
    expect(percentageOf(72, 80)).toBe(90);
    expect(percentageOf(1, 3)).toBe(33.3);
    expect(percentageOf(null, 100)).toBeNull();
    expect(percentageOf(10, 0)).toBeNull();
  });

  it("maps percentages to bands", () => {
    expect(gradeForPercentage(100)).toBe("A+");
    expect(gradeForPercentage(90)).toBe("A+");
    expect(gradeForPercentage(89.9)).toBe("A");
    expect(gradeForPercentage(70)).toBe("B+");
    expect(gradeForPercentage(33)).toBe("D");
    expect(gradeForPercentage(32.9)).toBe("E");
    expect(gradeForPercentage(null)).toBeNull();
  });

  it("derives pass, fail, absent and pending statuses", () => {
    expect(resultStatus({ isAbsent: true, marks: null, passingMarks: 40 })).toBe(
      "absent",
    );
    expect(resultStatus({ isAbsent: false, marks: null, passingMarks: 40 })).toBe(
      "pending",
    );
    expect(resultStatus({ isAbsent: false, marks: 40, passingMarks: 40 })).toBe(
      "pass",
    );
    expect(resultStatus({ isAbsent: false, marks: 39, passingMarks: 40 })).toBe(
      "fail",
    );
    expect(resultStatus({ isAbsent: false, marks: 39, passingMarks: null })).toBe(
      "pass",
    );
  });
});

describe("examMarkEntrySchema", () => {
  it("accepts marks and trims blank remarks", () => {
    const parsed = examMarkEntrySchema.safeParse(entryBase);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.marks_obtained).toBe(72);
      expect(parsed.data.remarks).toBeNull();
      expect(parsed.data.is_absent).toBe(false);
    }
  });

  it("accepts an absent student without marks", () => {
    const parsed = examMarkEntrySchema.safeParse({
      ...entryBase,
      marks_obtained: "",
      is_absent: "on",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.is_absent).toBe(true);
      expect(parsed.data.marks_obtained).toBeNull();
    }
  });

  it("rejects absent students that still carry marks", () => {
    const parsed = examMarkEntrySchema.safeParse({
      ...entryBase,
      is_absent: "on",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a blank mark for a present student", () => {
    const parsed = examMarkEntrySchema.safeParse({
      ...entryBase,
      marks_obtained: "  ",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects negative and oversized marks", () => {
    expect(
      examMarkEntrySchema.safeParse({ ...entryBase, marks_obtained: "-1" })
        .success,
    ).toBe(false);
    expect(
      examMarkEntrySchema.safeParse({ ...entryBase, marks_obtained: "1001" })
        .success,
    ).toBe(false);
  });
});
