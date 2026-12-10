import { describe, expect, it } from "vitest";

import { timetableEntrySchema } from "@/features/timetable/schemas/timetable";

const base = {
  academic_year_id: "22222222-2222-4222-8222-222222222222",
  class_id: "40000000-0000-4000-8000-000000000008",
  section_id: "679b0410-4b19-4ff9-a305-9ce659846922",
  subject_id: "60000000-0000-4000-8000-000000000002",
  teacher_id: "a0000000-0000-4000-8000-000000000001",
  day_of_week: 1,
  period_number: 1,
  start_time: "09:00",
  end_time: "09:45",
  room: "Room 8B",
};

describe("timetableEntrySchema", () => {
  it("accepts a well-formed period", () => {
    const result = timetableEntrySchema.safeParse(base);

    expect(result.success).toBe(true);
  });

  it("coerces form-encoded day and period values", () => {
    const result = timetableEntrySchema.safeParse({
      ...base,
      day_of_week: "6",
      period_number: "2",
    });

    expect(result.success).toBe(true);
    expect(result.data?.day_of_week).toBe(6);
    expect(result.data?.period_number).toBe(2);
  });

  it("treats a blank room as absent", () => {
    const result = timetableEntrySchema.safeParse({ ...base, room: "   " });

    expect(result.success).toBe(true);
    expect(result.data?.room).toBeUndefined();
  });

  it("rejects an end time that is not after the start time", () => {
    const result = timetableEntrySchema.safeParse({
      ...base,
      start_time: "10:00",
      end_time: "10:00",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "End time must be later than start time.",
    );
  });

  it("rejects days outside Monday to Sunday", () => {
    expect(timetableEntrySchema.safeParse({ ...base, day_of_week: 0 }).success).toBe(
      false,
    );
    expect(timetableEntrySchema.safeParse({ ...base, day_of_week: 8 }).success).toBe(
      false,
    );
  });

  it("rejects non-positive period numbers", () => {
    expect(timetableEntrySchema.safeParse({ ...base, period_number: 0 }).success).toBe(
      false,
    );
  });

  it("rejects malformed times", () => {
    expect(timetableEntrySchema.safeParse({ ...base, start_time: "9am" }).success).toBe(
      false,
    );
  });

  it("rejects non-uuid references", () => {
    expect(
      timetableEntrySchema.safeParse({ ...base, subject_id: "mathematics" }).success,
    ).toBe(false);
  });
});
