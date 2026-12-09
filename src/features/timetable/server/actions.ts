"use server";

import { revalidatePath } from "next/cache";

import { timetableEntrySchema } from "@/features/timetable/schemas/timetable";
import { getSchoolClient, type SchoolClient } from "@/lib/school-context";
import { errorState, formValues, successState, type FormState } from "@/lib/form-state";
import { rolesCan } from "@/lib/auth/permissions";
import type { TimetableEntryRow } from "@/types/database";

const PATHS = {
  administratorList: "/dashboard/administrator/timetable",
  teacher: "/dashboard/teacher/timetable",
  student: "/dashboard/student/timetable",
  parent: "/dashboard/parent/timetable",
} as const;

type ManageableTimetableClient = SchoolClient & {
  isManager: boolean;
  teacherId?: string;
};

function revalidateTimetable(entryId?: string) {
  revalidatePath(PATHS.administratorList);
  revalidatePath(PATHS.teacher);
  revalidatePath(PATHS.student);
  revalidatePath(PATHS.parent);

  if (entryId) {
    revalidatePath(`${PATHS.administratorList}/${entryId}`);
  }
}

async function requireTimetableAccess(): Promise<ManageableTimetableClient | null> {
  const client = await getSchoolClient();

  if (rolesCan(client.context.dashboardRoles, "academics.manage")) {
    return { ...client, isManager: true };
  }

  const { data } = await client.supabase
    .from("teachers")
    .select("id, status")
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id)
    .maybeSingle();

  if (!data || data.status === "inactive") {
    return null;
  }

  return { ...client, isManager: false, teacherId: data.id };
}

function overlaps(startA: string, endA: string, startB: string, endB: string): boolean {
  const aStart = startA.length === 5 ? `${startA}:00` : startA;
  const aEnd = endA.length === 5 ? `${endA}:00` : endA;
  const bStart = startB.length === 5 ? `${startB}:00` : startB;
  const bEnd = endB.length === 5 ? `${endB}:00` : endB;

  // Half-open intervals [start, end): touching endpoints are allowed.
  return aStart < bEnd && aEnd > bStart;
}

function formatTime(value: string | null): string {
  if (!value) return "—";
  return value.length === 5 ? `${value}:00` : value;
}

async function teacherHasAssignment(
  client: ManageableTimetableClient,
  academicYearId: string,
  classId: string,
  sectionId: string | null,
  subjectId: string,
): Promise<boolean> {
  if (client.isManager) return true;

  const teacherId = client.teacherId;

  if (!teacherId) return false;

  const { data } = await client.supabase.rpc("teacher_has_timetable_assignment", {
    target_school_id: client.schoolId,
    target_teacher_id: teacherId,
    target_class_id: classId,
    target_section_id: sectionId,
    target_subject_id: subjectId,
    target_academic_year_id: academicYearId,
  });

  return Boolean(data);
}

async function findTimetableConflict(
  client: ManageableTimetableClient,
  input: {
    teacher_id: string;
    academic_year_id: string;
    class_id: string;
    section_id: string;
    subject_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    room?: string | null;
    exclude_id?: string;
  },
): Promise<string | null> {
  const { supabase, schoolId } = client;

  const teacherQuery = supabase
    .from("timetable_entries")
    .select("id, start_time, end_time")
    .eq("school_id", schoolId)
    .eq("teacher_id", input.teacher_id)
    .eq("academic_year_id", input.academic_year_id)
    .eq("day_of_week", input.day_of_week);

  const { data: teacherRows } = await teacherQuery;

  for (const row of (teacherRows ?? []) as Array<Pick<TimetableEntryRow, "id" | "start_time" | "end_time">>) {
    if (row.id === input.exclude_id) continue;

    if (overlaps(input.start_time, input.end_time, row.start_time, row.end_time)) {
      return `The teacher is already scheduled in another period (${formatTime(row.start_time)}–${formatTime(row.end_time)}).`;
    }
  }

  const classQuery = supabase
    .from("timetable_entries")
    .select("id, start_time, end_time")
    .eq("school_id", schoolId)
    .eq("academic_year_id", input.academic_year_id)
    .eq("class_id", input.class_id)
    .eq("section_id", input.section_id)
    .eq("day_of_week", input.day_of_week);

  const { data: classRows } = await classQuery;

  for (const row of (classRows ?? []) as Array<Pick<TimetableEntryRow, "id" | "start_time" | "end_time">>) {
    if (row.id === input.exclude_id) continue;

    if (overlaps(input.start_time, input.end_time, row.start_time, row.end_time)) {
      return "This class or section already has another subject scheduled in that period.";
    }
  }

  const roomQuery = supabase
    .from("timetable_entries")
    .select("id, start_time, end_time, room")
    .eq("school_id", schoolId)
    .eq("academic_year_id", input.academic_year_id)
    .eq("day_of_week", input.day_of_week)
    .not("room", "is", null);

  const { data: roomRows } = await roomQuery;

  for (const row of (roomRows ?? []) as Array<Pick<TimetableEntryRow, "id" | "start_time" | "end_time" | "room">>) {
    if (row.id === input.exclude_id) continue;
    if (!input.room) continue;
    if (row.room !== input.room) continue;

    if (overlaps(input.start_time, input.end_time, row.start_time, row.end_time)) {
      return `Room ${input.room} is already booked for another class during this period.`;
    }
  }

  return null;
}

export async function createTimetableEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTimetableAccess();

  if (!client) {
    return errorState("You do not have permission to manage the timetable.");
  }

  const parsed = timetableEntrySchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const values = parsed.data;

  if (!client.isManager) {
    const allowed = await teacherHasAssignment(
      client,
      values.academic_year_id,
      values.class_id,
      values.section_id,
      values.subject_id,
    );

    if (!allowed) {
      return errorState("You are not authorised to create timetable entries for this class and subject.");
    }
  }

  const conflict = await findTimetableConflict(client, {
    teacher_id: values.teacher_id,
    academic_year_id: values.academic_year_id,
    class_id: values.class_id,
    section_id: values.section_id,
    subject_id: values.subject_id,
    day_of_week: values.day_of_week,
    start_time: values.start_time,
    end_time: values.end_time,
    room: values.room,
  });

  if (conflict) {
    return errorState(conflict);
  }

  const { data, error } = await client.supabase
    .from("timetable_entries")
    .insert({
      school_id: client.schoolId,
      academic_year_id: values.academic_year_id,
      class_id: values.class_id,
      section_id: values.section_id,
      subject_id: values.subject_id,
      teacher_id: values.teacher_id,
      day_of_week: values.day_of_week,
      period_number: values.period_number,
      start_time: values.start_time,
      end_time: values.end_time,
      room: values.room ?? null,
      created_by: client.context.user.id,
      updated_by: client.context.user.id,
    })
    .select("id")
    .single();

  if (error) {
    console.error("[timetable] Create entry failed", error.code);
    return errorState(
      error.code === "23505"
        ? "That class, section and period already has a timetable entry."
        : "Could not create the timetable entry.",
    );
  }

  revalidateTimetable(data.id);
  return successState("Timetable entry created.");
}

export async function saveTimetableEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = String(formData.get("id") ?? "").trim();

  if (id) {
    return updateTimetableEntryAction(_previous, formData);
  }

  return createTimetableEntryAction(_previous, formData);
}

export async function updateTimetableEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTimetableAccess();

  if (!client) {
    return errorState("You do not have permission to manage the timetable.");
  }

  const id = String(formData.get("id") ?? "").trim();
  const parsed = timetableEntrySchema.safeParse(formValues(formData));

  if (!id) {
    return errorState("Missing timetable entry reference.");
  }

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const values = parsed.data;

  const { data: existing } = await client.supabase
    .from("timetable_entries")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return errorState("That timetable entry could not be found.");
  }

  if (!client.isManager) {
    const allowed = await teacherHasAssignment(
      client,
      existing.academic_year_id,
      existing.class_id,
      existing.section_id,
      existing.subject_id,
    );

    if (!allowed) {
      return errorState("You are not authorised to edit this timetable entry.");
    }
  }

  const conflict = await findTimetableConflict(client, {
    teacher_id: values.teacher_id,
    academic_year_id: values.academic_year_id,
    class_id: values.class_id,
    section_id: values.section_id,
    subject_id: values.subject_id,
    day_of_week: values.day_of_week,
    start_time: values.start_time,
    end_time: values.end_time,
    room: values.room,
    exclude_id: id,
  });

  if (conflict) {
    return errorState(conflict);
  }

  const { error } = await client.supabase
    .from("timetable_entries")
    .update({
      academic_year_id: values.academic_year_id,
      class_id: values.class_id,
      section_id: values.section_id,
      subject_id: values.subject_id,
      teacher_id: values.teacher_id,
      day_of_week: values.day_of_week,
      period_number: values.period_number,
      start_time: values.start_time,
      end_time: values.end_time,
      room: values.room ?? null,
      updated_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", id);

  if (error) {
    console.error("[timetable] Update entry failed", error.code);
    return errorState(
      error.code === "23505"
        ? "That class, section and period already has a timetable entry."
        : "Could not update the timetable entry.",
    );
  }

  revalidateTimetable(id);
  return successState("Timetable entry updated.");
}

export async function deleteTimetableEntryAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireTimetableAccess();

  if (!client) {
    return errorState("You do not have permission to manage the timetable.");
  }

  const id = String(formData.get("id") ?? "").trim();

  if (!id) {
    return errorState("Missing timetable entry reference.");
  }

  const { data: existing } = await client.supabase
    .from("timetable_entries")
    .select("id, teacher_id, academic_year_id, class_id, section_id, subject_id")
    .eq("school_id", client.schoolId)
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return errorState("That timetable entry could not be found.");
  }

  if (!client.isManager) {
    const allowed = await teacherHasAssignment(
      client,
      existing.academic_year_id,
      existing.class_id,
      existing.section_id,
      existing.subject_id,
    );

    if (!allowed) {
      return errorState("You are not authorised to delete this timetable entry.");
    }
  }

  const { error } = await client.supabase
    .from("timetable_entries")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", id);

  if (error) {
    console.error("[timetable] Delete entry failed", error.code);
    return errorState("Could not delete the timetable entry.");
  }

  revalidateTimetable(id);
  return successState("Timetable entry deleted.");
}
