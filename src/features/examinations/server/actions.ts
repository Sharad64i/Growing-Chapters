"use server";

import { revalidatePath } from "next/cache";

import {
  examDateInRange,
  examScheduleSchema,
  examSchema,
} from "@/features/examinations/schemas/examination";
import { examMarkEntrySchema } from "@/features/examinations/schemas/exam-mark";
import { getSchoolClient, type SchoolClient } from "@/lib/school-context";
import { errorState, formValues, successState, type FormState } from "@/lib/form-state";
import { rolesCan } from "@/lib/auth/permissions";
import type { ExamRow, ExamScheduleRow } from "@/types/database";

const PATHS = {
  administrator: "/dashboard/administrator/examinations",
  teacher: "/dashboard/teacher/examinations",
  student: "/dashboard/student/examinations",
  parent: "/dashboard/parent/examinations",
} as const;

function revalidateExams(examId?: string, scheduleId?: string) {
  for (const path of Object.values(PATHS)) {
    revalidatePath(path);
  }

  if (examId) {
    revalidatePath(`${PATHS.administrator}/${examId}`);
    revalidatePath(`${PATHS.administrator}/${examId}/edit`);
  }

  if (examId && scheduleId) {
    revalidatePath(
      `${PATHS.administrator}/${examId}/schedules/${scheduleId}/marks`,
    );
    revalidatePath(
      `${PATHS.teacher}/${examId}/schedules/${scheduleId}/marks`,
    );
  }
}

/**
 * Exam setup and the exam timetable are administrative operations. Teachers,
 * students and guardians get read-only views, so only school managers reach
 * the mutations below.
 */
async function requireExamManager(): Promise<SchoolClient | null> {
  const client = await getSchoolClient();

  if (!rolesCan(client.context.dashboardRoles, "academics.manage")) {
    return null;
  }

  return client;
}

function normaliseTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

function overlaps(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  const aStart = normaliseTime(startA);
  const aEnd = normaliseTime(endA);
  const bStart = normaliseTime(startB);
  const bEnd = normaliseTime(endB);

  // Half-open intervals [start, end): touching endpoints are allowed.
  return aStart < bEnd && aEnd > bStart;
}

function timeLabel(value: string): string {
  return normaliseTime(value).slice(0, 5);
}

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export async function saveExamAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireExamManager();

  if (!client) {
    return errorState("You do not have permission to manage examinations.");
  }

  const parsed = examSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const values = parsed.data;
  const examId = String(formData.get("id") ?? "").trim();

  if (!examId) {
    const { data, error } = await client.supabase
      .from("exams")
      .insert({
        school_id: client.schoolId,
        academic_year_id: values.academic_year_id,
        name: values.name,
        exam_type: values.exam_type,
        description: values.description ?? null,
        starts_on: values.starts_on,
        ends_on: values.ends_on,
        published_at: values.publish ? new Date().toISOString() : null,
        created_by: client.context.user.id,
        updated_by: client.context.user.id,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[examinations] Create exam failed", error.code);
      return errorState(
        error.code === "23505"
          ? "An exam with that name already exists for the academic year."
          : error.code === "23503"
            ? "That academic year is not available in this school."
            : "Could not create the exam.",
      );
    }

    revalidateExams(data.id);
    return successState(
      values.publish ? "Exam created and published." : "Exam draft created.",
    );
  }

  const existing = await getExamRow(client, examId);

  if (!existing) {
    return errorState("That exam could not be found.");
  }

  const { error } = await client.supabase
    .from("exams")
    .update({
      academic_year_id: values.academic_year_id,
      name: values.name,
      exam_type: values.exam_type,
      description: values.description ?? null,
      starts_on: values.starts_on,
      ends_on: values.ends_on,
      published_at: values.publish
        ? (existing.published_at ?? new Date().toISOString())
        : null,
      updated_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", examId);

  if (error) {
    console.error("[examinations] Update exam failed", error.code);
    return errorState(
      error.code === "23505"
        ? "An exam with that name already exists for the academic year."
        : error.code === "23503"
          ? "That academic year is not available in this school."
          : "Could not update the exam.",
    );
  }

  revalidateExams(examId);
  return successState("Exam updated.");
}

export async function deleteExamAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireExamManager();

  if (!client) {
    return errorState("You do not have permission to manage examinations.");
  }

  const examId = String(formData.get("id") ?? "").trim();

  if (!examId) {
    return errorState("Missing exam reference.");
  }

  const existing = await getExamRow(client, examId);

  if (!existing) {
    return errorState("That exam could not be found.");
  }

  const { error } = await client.supabase
    .from("exams")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", examId);

  if (error) {
    console.error("[examinations] Delete exam failed", error.code);
    return errorState("Could not delete the exam.");
  }

  revalidateExams(examId);
  return successState("Exam deleted.");
}

export async function setExamPublishedAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireExamManager();

  if (!client) {
    return errorState("You do not have permission to manage examinations.");
  }

  const examId = String(formData.get("id") ?? "").trim();
  const shouldPublish = String(formData.get("published") ?? "") === "true";

  if (!examId) {
    return errorState("Missing exam reference.");
  }

  const existing = await getExamRow(client, examId);

  if (!existing) {
    return errorState("That exam could not be found.");
  }

  const { error } = await client.supabase
    .from("exams")
    .update({
      published_at: shouldPublish
        ? (existing.published_at ?? new Date().toISOString())
        : null,
      updated_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", examId);

  if (error) {
    console.error("[examinations] Publish exam failed", error.code);
    return errorState("Could not update the exam status.");
  }

  revalidateExams(examId);
  return successState(
    shouldPublish
      ? "Exam published. Students and guardians can now see the timetable."
      : "Exam moved back to draft. Students and guardians can no longer see it.",
  );
}

async function getExamRow(
  client: SchoolClient,
  examId: string,
): Promise<ExamRow | null> {
  const { data } = await client.supabase
    .from("exams")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", examId)
    .maybeSingle();

  return data ?? null;
}

type ConflictCheckInput = {
  exam: ExamRow;
  class_id: string;
  section_id: string | null;
  subject_id: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  room?: string;
  exclude_id?: string;
};

async function findScheduleConflict(
  client: SchoolClient,
  input: ConflictCheckInput,
): Promise<string | null> {
  const { supabase, schoolId } = client;

  const { data: sameExamRows } = await supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .eq("exam_id", input.exam.id)
    .eq("class_id", input.class_id)
    .eq("subject_id", input.subject_id);

  for (const row of (sameExamRows ?? []) as ExamScheduleRow[]) {
    if (row.id === input.exclude_id) continue;
    if (
      row.section_id === null ||
      input.section_id === null ||
      row.section_id === input.section_id
    ) {
      return "This class already has a paper for that subject in this exam.";
    }
  }

  const { data: dayRows } = await supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .eq("academic_year_id", input.exam.academic_year_id)
    .eq("exam_date", input.exam_date)
    .eq("class_id", input.class_id);

  for (const row of (dayRows ?? []) as ExamScheduleRow[]) {
    if (row.id === input.exclude_id) continue;
    if (
      row.section_id !== null &&
      input.section_id !== null &&
      row.section_id !== input.section_id
    ) {
      continue;
    }

    if (overlaps(input.start_time, input.end_time, row.start_time, row.end_time)) {
      return `This class already has a paper at ${timeLabel(row.start_time)}–${timeLabel(
        row.end_time,
      )} on ${formatDate(input.exam_date)}.`;
    }
  }

  if (input.room) {
    const room = input.room.trim().toLowerCase();

    const { data: roomRows } = await supabase
      .from("exam_schedules")
      .select("*")
      .eq("school_id", schoolId)
      .eq("academic_year_id", input.exam.academic_year_id)
      .eq("exam_date", input.exam_date)
      .not("room", "is", null);

    for (const row of (roomRows ?? []) as ExamScheduleRow[]) {
      if (row.id === input.exclude_id) continue;
      if ((row.room ?? "").trim().toLowerCase() !== room) continue;

      if (
        overlaps(input.start_time, input.end_time, row.start_time, row.end_time)
      ) {
        return `Room ${input.room.trim()} is already booked at ${timeLabel(
          row.start_time,
        )}–${timeLabel(row.end_time)} on ${formatDate(input.exam_date)}.`;
      }
    }
  }

  return null;
}

export async function saveExamScheduleAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireExamManager();

  if (!client) {
    return errorState("You do not have permission to manage examinations.");
  }

  const examId = String(formData.get("exam_id") ?? "").trim();
  const scheduleId = String(formData.get("id") ?? "").trim();

  if (!examId) {
    return errorState("Missing exam reference.");
  }

  const exam = await getExamRow(client, examId);

  if (!exam) {
    return errorState("That exam could not be found.");
  }

  const parsed = examScheduleSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const values = parsed.data;

  if (!examDateInRange(values.exam_date, exam.starts_on, exam.ends_on)) {
    return errorState(
      `Choose a paper date between ${formatDate(exam.starts_on)} and ${formatDate(
        exam.ends_on,
      )}.`,
    );
  }

  const { data: section } = values.section_id
    ? await client.supabase
        .from("sections")
        .select("id")
        .eq("school_id", client.schoolId)
        .eq("id", values.section_id)
        .eq("class_id", values.class_id)
        .eq("academic_year_id", exam.academic_year_id)
        .maybeSingle()
    : { data: { id: null as string | null } };

  if (values.section_id && !section) {
    return errorState(
      "That section does not belong to the selected class and academic year.",
    );
  }

  if (scheduleId) {
    const { data: existing } = await client.supabase
      .from("exam_schedules")
      .select("id")
      .eq("school_id", client.schoolId)
      .eq("id", scheduleId)
      .eq("exam_id", examId)
      .maybeSingle();

    if (!existing) {
      return errorState("That exam paper could not be found.");
    }
  }

  const conflict = await findScheduleConflict(client, {
    exam,
    class_id: values.class_id,
    section_id: values.section_id ?? null,
    subject_id: values.subject_id,
    exam_date: values.exam_date,
    start_time: values.start_time,
    end_time: values.end_time,
    room: values.room,
    exclude_id: scheduleId || undefined,
  });

  if (conflict) {
    return errorState(conflict);
  }

  const payload = {
    school_id: client.schoolId,
    exam_id: examId,
    academic_year_id: exam.academic_year_id,
    class_id: values.class_id,
    section_id: values.section_id ?? null,
    subject_id: values.subject_id,
    exam_date: values.exam_date,
    start_time: values.start_time,
    end_time: values.end_time,
    room: values.room ?? null,
    max_marks: values.max_marks,
    passing_marks: values.passing_marks ?? null,
    updated_by: client.context.user.id,
  };

  if (scheduleId) {
    const { error } = await client.supabase
      .from("exam_schedules")
      .update(payload)
      .eq("school_id", client.schoolId)
      .eq("id", scheduleId);

    if (error) {
      console.error("[examinations] Update paper failed", error.code);
      return errorState(
        error.code === "23505"
          ? "This class already has a paper for that subject in this exam."
          : error.code === "23503"
            ? "One of the selected references is not available in this school."
            : "Could not update the exam paper.",
      );
    }

    revalidateExams(examId);
    return successState("Exam paper updated.");
  }

  const { error } = await client.supabase.from("exam_schedules").insert({
    ...payload,
    created_by: client.context.user.id,
  });

  if (error) {
    console.error("[examinations] Create paper failed", error.code);
    return errorState(
      error.code === "23505"
        ? "This class already has a paper for that subject in this exam."
        : error.code === "23503"
          ? "One of the selected references is not available in this school."
          : "Could not add the exam paper.",
    );
  }

  revalidateExams(examId);
  return successState("Exam paper added.");
}

export async function deleteExamScheduleAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireExamManager();

  if (!client) {
    return errorState("You do not have permission to manage examinations.");
  }

  const scheduleId = String(formData.get("id") ?? "").trim();
  const examId = String(formData.get("exam_id") ?? "").trim();

  if (!scheduleId || !examId) {
    return errorState("Missing exam paper reference.");
  }

  const { data: existing } = await client.supabase
    .from("exam_schedules")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("id", scheduleId)
    .eq("exam_id", examId)
    .maybeSingle();

  if (!existing) {
    return errorState("That exam paper could not be found.");
  }

  const { error } = await client.supabase
    .from("exam_schedules")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", scheduleId);

  if (error) {
    console.error("[examinations] Delete paper failed", error.code);
    return errorState("Could not delete the exam paper.");
  }

  revalidateExams(examId, scheduleId);
  return successState("Exam paper deleted.");
}

async function teacherCanMarkSchedule(
  client: SchoolClient,
  schedule: ExamScheduleRow,
): Promise<boolean> {
  const { data: teacher } = await client.supabase
    .from("teachers")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id)
    .maybeSingle();

  if (!teacher) return false;

  const { data: assignments } = await client.supabase
    .from("teacher_class_assignments")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("teacher_id", teacher.id)
    .eq("class_id", schedule.class_id)
    .eq("academic_year_id", schedule.academic_year_id);

  return (assignments ?? []).some(
    (assignment) =>
      assignment.section_id === null ||
      schedule.section_id === null ||
      assignment.section_id === schedule.section_id,
  );
}

/**
 * Marks entry is open to school managers and to teachers assigned to the
 * paper's class/section. The teacher check mirrors the RLS policy so users get
 * a readable error instead of a silent RLS failure.
 */
export async function saveExamMarksAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await getSchoolClient();
  const canManage = rolesCan(client.context.dashboardRoles, "academics.manage");

  const examId = String(formData.get("exam_id") ?? "").trim();
  const scheduleId = String(formData.get("schedule_id") ?? "").trim();

  if (!examId || !scheduleId) {
    return errorState("Missing exam paper reference.");
  }

  const { data: scheduleData } = await client.supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", scheduleId)
    .eq("exam_id", examId)
    .maybeSingle();

  const schedule = (scheduleData ?? null) as ExamScheduleRow | null;

  if (!schedule) {
    return errorState("That exam paper could not be found.");
  }

  if (!canManage && !(await teacherCanMarkSchedule(client, schedule))) {
    return errorState(
      "You can only enter marks for classes you are assigned to.",
    );
  }

  let studentsQuery = client.supabase
    .from("students")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("class_id", schedule.class_id)
    .is("deleted_at", null);

  if (schedule.section_id) {
    studentsQuery = studentsQuery.eq("section_id", schedule.section_id);
  }

  const [{ data: studentRows }, { data: existingRows }] = await Promise.all([
    studentsQuery,
    client.supabase
      .from("exam_marks")
      .select("student_id")
      .eq("school_id", client.schoolId)
      .eq("exam_schedule_id", scheduleId),
  ]);

  const students = studentRows ?? [];
  const studentIds = new Set(students.map((student) => student.id));
  const existingIds = new Set(
    (existingRows ?? []).map((row) => row.student_id),
  );

  const upserts: {
    school_id: string;
    exam_schedule_id: string;
    student_id: string;
    marks_obtained: number | null;
    is_absent: boolean;
    remarks: string | null;
    recorded_by: string;
    updated_by: string;
  }[] = [];
  const deletions: string[] = [];

  for (const student of students) {
    if (!formData.has(`marks_${student.id}`)) continue;

    const parsed = examMarkEntrySchema.safeParse({
      student_id: student.id,
      marks_obtained: formData.get(`marks_${student.id}`),
      is_absent: formData.get(`absent_${student.id}`),
      remarks: formData.get(`remarks_${student.id}`),
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return errorState(
        `${student.first_name} ${student.last_name}: ${
          issue?.message ?? "Enter valid marks."
        }`,
      );
    }

    const entry = parsed.data;

    if (!studentIds.has(entry.student_id)) {
      return errorState("One of the selected students is not in this paper.");
    }

    if (
      entry.marks_obtained !== null &&
      entry.marks_obtained > schedule.max_marks
    ) {
      return errorState(
        `${student.first_name} ${student.last_name}: marks cannot exceed ${schedule.max_marks}.`,
      );
    }

    const isBlank = entry.marks_obtained === null && !entry.is_absent;

    if (isBlank) {
      if (existingIds.has(student.id)) {
        deletions.push(student.id);
      }
      continue;
    }

    upserts.push({
      school_id: client.schoolId,
      exam_schedule_id: scheduleId,
      student_id: student.id,
      marks_obtained: entry.is_absent ? null : entry.marks_obtained,
      is_absent: entry.is_absent,
      remarks: entry.remarks,
      recorded_by: client.context.user.id,
      updated_by: client.context.user.id,
    });
  }

  if (upserts.length === 0 && deletions.length === 0) {
    return errorState("Enter marks for at least one student.");
  }

  if (upserts.length > 0) {
    const { error } = await client.supabase
      .from("exam_marks")
      .upsert(upserts, {
        onConflict: "school_id,exam_schedule_id,student_id",
      });

    if (error) {
      console.error("[examinations] Save marks failed", error.code);
      return errorState(
        error.code === "23514"
          ? "Marks must be zero or more and cannot exceed the paper maximum."
          : error.code === "23503"
            ? "One of the selected students is not enrolled in this paper."
            : error.code === "42501"
              ? "You do not have permission to save marks for this paper."
              : "Could not save the marks.",
      );
    }
  }

  if (deletions.length > 0) {
    const { error } = await client.supabase
      .from("exam_marks")
      .delete()
      .eq("school_id", client.schoolId)
      .eq("exam_schedule_id", scheduleId)
      .in("student_id", deletions);

    if (error) {
      console.error("[examinations] Clear marks failed", error.code);
      return errorState("Could not clear the selected marks.");
    }
  }

  revalidateExams(examId, scheduleId);
  return successState("Marks saved.");
}
