import { z } from "zod";

export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "late",
  "excused",
  "not_marked",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  excused: "Excused",
  not_marked: "Not marked",
};

export const ATTENDANCE_STATUS_TONES: Record<
  AttendanceStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  present: "default",
  absent: "destructive",
  late: "secondary",
  excused: "outline",
  not_marked: "outline",
};

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format");

const optionalUuid = (message: string) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().uuid(message).optional(),
  );

export const attendanceSessionSchema = z.object({
  academic_year_id: z.string().uuid("Choose an academic year"),
  class_id: z.string().uuid("Choose a class"),
  section_id: optionalUuid("Choose a section"),
  attendance_date: isoDate,
  session_label: z
    .string()
    .trim()
    .min(1, "Give this attendance session a label")
    .max(40, "Session label is too long")
    .default("Daily"),
});

export type AttendanceSessionInput = z.infer<typeof attendanceSessionSchema>;

export const attendanceCorrectionSchema = z.object({
  attendance_id: z.string().uuid("Attendance record is required"),
  status: z.enum(ATTENDANCE_STATUSES),
  note: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(500, "Note is too long").optional(),
  ),
});

export const sessionTeacherSchema = z.object({
  session_id: z.string().uuid("Attendance session is required"),
  teacher_id: z.string().uuid("Choose a teacher"),
});
