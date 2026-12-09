"use server";

import { revalidatePath } from "next/cache";

import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  attendanceCorrectionSchema,
  attendanceSessionSchema,
  sessionTeacherSchema,
  type AttendanceStatus,
} from "@/features/attendance/schemas/attendance";
import { getAttendanceRegister } from "@/features/attendance/server/queries";
import {
  errorState,
  formValues,
  successState,
  type FormState,
} from "@/lib/form-state";
import { getSchoolClient } from "@/lib/school-context";
import type { AttendanceSessionRow } from "@/types/database";

const PATHS = {
  teacher: "/dashboard/teacher/attendance",
  admin: "/dashboard/administrator/attendance",
  student: "/dashboard/student/attendance",
  parent: "/dashboard/parent/attendance",
} as const;

function revalidateAttendance(sessionId?: string) {
  revalidatePath(PATHS.teacher);
  revalidatePath(PATHS.admin);
  revalidatePath(PATHS.student);
  revalidatePath(PATHS.parent);

  if (sessionId) {
    revalidatePath(`${PATHS.admin}/${sessionId}`);
    revalidatePath(`${PATHS.teacher}/register`);
  }
}

async function requireAttendanceTeacher() {
  const client = await getSchoolClient();
  const isAdministrator = client.context.dashboardRoles.includes("administrator");
  const isTeacher = client.context.dashboardRoles.includes("teacher");

  if (!isAdministrator && !isTeacher) {
    return null;
  }

  let teacherId: string | null = null;

  if (isTeacher) {
    const { data } = await client.supabase
      .from("teachers")
      .select("id, status")
      .eq("school_id", client.schoolId)
      .eq("user_id", client.context.user.id)
      .maybeSingle();

    if (data && data.status !== "inactive") {
      teacherId = data.id;
    }

    if (!isAdministrator && !teacherId) {
      return null;
    }
  }

  return { ...client, isAdministrator, teacherId };
}

async function teacherIsClassTeacherFor(
  supabase: Awaited<ReturnType<typeof getSchoolClient>>["supabase"],
  schoolId: string,
  teacherId: string,
  session: Pick<
    AttendanceSessionRow,
    "class_id" | "section_id" | "academic_year_id"
  >,
): Promise<boolean> {
  const { data } = await supabase
    .from("teacher_class_assignments")
    .select("section_id, is_class_teacher")
    .eq("school_id", schoolId)
    .eq("teacher_id", teacherId)
    .eq("class_id", session.class_id)
    .eq("academic_year_id", session.academic_year_id)
    .eq("is_class_teacher", true);

  return (data ?? []).some(
    (assignment) =>
      assignment.section_id === null ||
      assignment.section_id === session.section_id,
  );
}

async function teacherCanManageSession(
  client: Awaited<ReturnType<typeof requireAttendanceTeacher>>,
  session: AttendanceSessionRow,
): Promise<boolean> {
  if (!client) return false;
  if (client.isAdministrator) return true;
  if (!client.teacherId) return false;

  const isClassTeacher = await teacherIsClassTeacherFor(
    client.supabase,
    client.schoolId,
    client.teacherId,
    session,
  );

  if (isClassTeacher) return true;

  const { data } = await client.supabase
    .from("attendance_session_teachers")
    .select("session_id")
    .eq("school_id", client.schoolId)
    .eq("session_id", session.id)
    .eq("teacher_id", client.teacherId)
    .maybeSingle();

  return Boolean(data);
}

async function findOrCreateSession(
  client: NonNullable<Awaited<ReturnType<typeof requireAttendanceTeacher>>>,
  input: {
    academic_year_id: string;
    class_id: string;
    section_id?: string;
    attendance_date: string;
    session_label: string;
  },
): Promise<{ session?: AttendanceSessionRow; error?: string }> {
  const { supabase, schoolId, context, isAdministrator, teacherId } = client;

  if (!isAdministrator) {
    if (!teacherId) {
      return { error: "You do not have permission to manage attendance." };
    }

    const allowed = await teacherIsClassTeacherFor(supabase, schoolId, teacherId, {
      class_id: input.class_id,
      section_id: input.section_id ?? null,
      academic_year_id: input.academic_year_id,
    });

    if (!allowed) {
      return {
        error:
          "Only the class teacher can take daily attendance for this class and section.",
      };
    }
  }

  let existingQuery = supabase
    .from("attendance_sessions")
    .select("*")
    .eq("school_id", schoolId)
    .eq("academic_year_id", input.academic_year_id)
    .eq("class_id", input.class_id)
    .eq("attendance_date", input.attendance_date)
    .eq("session_label", input.session_label);

  existingQuery = input.section_id
    ? existingQuery.eq("section_id", input.section_id)
    : existingQuery.is("section_id", null);

  const { data: existing } = await existingQuery.maybeSingle();

  if (existing) return { session: existing };

  const { data: created, error } = await supabase
    .from("attendance_sessions")
    .insert({
      school_id: schoolId,
      academic_year_id: input.academic_year_id,
      class_id: input.class_id,
      section_id: input.section_id ?? null,
      attendance_date: input.attendance_date,
      session_label: input.session_label,
      status: "draft",
      created_by: context.user.id,
      updated_by: context.user.id,
    })
    .select("*")
    .single();

  if (error) {
    // A concurrent request may have created the same session. Re-read it so the
    // register can still be saved without surfacing a duplicate-key error.
    if (error.code === "23505") {
      let racedQuery = supabase
        .from("attendance_sessions")
        .select("*")
        .eq("school_id", schoolId)
        .eq("academic_year_id", input.academic_year_id)
        .eq("class_id", input.class_id)
        .eq("attendance_date", input.attendance_date)
        .eq("session_label", input.session_label);

      racedQuery = input.section_id
        ? racedQuery.eq("section_id", input.section_id)
        : racedQuery.is("section_id", null);

      const { data: raced } = await racedQuery.maybeSingle();

      if (raced) return { session: raced };
    }

    console.error("[attendance] Could not create session", error.code);
    return { error: "Could not start the attendance session." };
  }

  return { session: created };
}

export async function saveAttendanceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAttendanceTeacher();
  if (!client) {
    return errorState("You do not have permission to manage attendance.");
  }

  const { supabase, schoolId, context } = client;
  const sessionId = String(formData.get("sessionId") ?? "").trim();
  const submit = String(formData.get("saveMode") ?? "draft") === "submit";

  let session: AttendanceSessionRow | undefined;

  if (sessionId) {
    const { data } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", sessionId)
      .maybeSingle();

    if (!data) {
      return errorState("That attendance session could not be found.");
    }

    if (!(await teacherCanManageSession(client, data))) {
      return errorState(
        "You are not authorised to edit attendance for this session.",
      );
    }

    session = data;
  } else {
    const parsed = attendanceSessionSchema.safeParse(formValues(formData));

    if (!parsed.success) {
      return errorState(parsed.error);
    }

    const result = await findOrCreateSession(client, parsed.data);
    if (result.error || !result.session) {
      return errorState(result.error ?? "Could not start the attendance session.");
    }

    session = result.session;
  }

  const register = await getAttendanceRegister({
    sessionId: session.id,
    academicYearId: session.academic_year_id,
    classId: session.class_id,
    sectionId: session.section_id,
    attendanceDate: session.attendance_date,
    sessionLabel: session.session_label,
  });

  if (!register) {
    return errorState(
      "You are not authorised to edit attendance for this session.",
    );
  }

  const inserts: Array<{
    school_id: string;
    student_id: string;
    session_id: string;
    attendance_date: string;
    status: AttendanceStatus;
    note: string | null;
    recorded_by: string;
    updated_by: string;
  }> = [];
  const updates: Array<{
    id: string;
    status: AttendanceStatus;
    note: string | null;
  }> = [];

  for (const student of register.students) {
    const statusKey = `status_${student.id}`;
    if (!formData.has(statusKey)) continue;

    const rawStatus = String(formData.get(statusKey) ?? "not_marked");
    const status: AttendanceStatus = ATTENDANCE_STATUSES.includes(
      rawStatus as AttendanceStatus,
    )
      ? (rawStatus as AttendanceStatus)
      : "not_marked";

    const noteValue = String(formData.get(`note_${student.id}`) ?? "").trim();
    const note = noteValue.length > 0 ? noteValue.slice(0, 500) : null;

    if (student.attendance) {
      if (
        student.attendance.status !== status ||
        (student.attendance.note ?? null) !== note
      ) {
        updates.push({ id: student.attendance.id, status, note });
      }
    } else {
      inserts.push({
        school_id: schoolId,
        student_id: student.id,
        session_id: session.id,
        attendance_date: session.attendance_date,
        status,
        note,
        recorded_by: context.user.id,
        updated_by: context.user.id,
      });
    }
  }

  if (inserts.length > 0) {
    const { error } = await supabase.from("student_attendance").insert(inserts);

    if (error) {
      console.error("[attendance] Could not save attendance", error.code);
      return errorState(
        error.code === "23505"
          ? "Some students already have attendance for this session. Reload the register and try again."
          : "Could not save attendance. Please try again.",
      );
    }
  }

  for (const update of updates) {
    const { error } = await supabase
      .from("student_attendance")
      .update({
        status: update.status,
        note: update.note,
        updated_by: context.user.id,
      })
      .eq("school_id", schoolId)
      .eq("id", update.id);

    if (error) {
      console.error("[attendance] Could not update attendance", error.code);
      return errorState("Could not save one of the attendance changes.");
    }
  }

  const { error: sessionError } = await supabase
    .from("attendance_sessions")
    .update({
      status: submit ? "submitted" : session.status === "submitted" ? "submitted" : "draft",
      submitted_by: submit ? context.user.id : session.submitted_by,
      submitted_at: submit ? new Date().toISOString() : session.submitted_at,
      updated_by: context.user.id,
    })
    .eq("school_id", schoolId)
    .eq("id", session.id);

  if (sessionError) {
    console.error("[attendance] Could not update session", sessionError.code);
    return errorState("Attendance was saved, but the session status could not be updated.");
  }

  revalidateAttendance(session.id);

  return successState(
    submit
      ? "Attendance submitted."
      : "Attendance saved as a draft.",
  );
}

export async function correctAttendanceAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await requireAttendanceTeacher();
  if (!client) {
    return errorState("You do not have permission to correct attendance.");
  }

  const parsed = attendanceCorrectionSchema.safeParse(formValues(formData));

  if (!parsed.success) {
    return errorState(parsed.error);
  }

  const { supabase, schoolId, context } = client;
  const { data: record } = await supabase
    .from("student_attendance")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", parsed.data.attendance_id)
    .maybeSingle();

  if (!record) {
    return errorState("That attendance record could not be found.");
  }

  if (record.session_id) {
    const { data: session } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", record.session_id)
      .maybeSingle();

    if (!session || !(await teacherCanManageSession(client, session))) {
      return errorState("You are not authorised to correct this attendance record.");
    }
  } else if (!context.dashboardRoles.includes("administrator")) {
    return errorState("Only a school administrator can correct legacy attendance.");
  }

  const { error } = await supabase
    .from("student_attendance")
    .update({
      status: parsed.data.status,
      note: parsed.data.note ?? null,
      updated_by: context.user.id,
    })
    .eq("school_id", schoolId)
    .eq("id", record.id);

  if (error) {
    console.error("[attendance] Could not correct attendance", error.code);
    return errorState("Could not correct the attendance record.");
  }

  revalidateAttendance(record.session_id ?? undefined);

  return successState(
    `Attendance corrected to ${ATTENDANCE_STATUS_LABELS[parsed.data.status]}.`,
  );
}

export async function authorizeSessionTeacherAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await getSchoolClient();
  if (!client.context.dashboardRoles.includes("administrator")) {
    return errorState("Only a school administrator can authorise attendance teachers.");
  }

  const parsed = sessionTeacherSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const { supabase, schoolId, context } = client;
  const { data: session } = await supabase
    .from("attendance_sessions")
    .select("id")
    .eq("school_id", schoolId)
    .eq("id", parsed.data.session_id)
    .maybeSingle();

  if (!session) {
    return errorState("That attendance session could not be found.");
  }

  const { data: teacher } = await supabase
    .from("teachers")
    .select("id, status")
    .eq("school_id", schoolId)
    .eq("id", parsed.data.teacher_id)
    .maybeSingle();

  if (!teacher || teacher.status === "inactive") {
    return errorState("Choose an active teacher from this school.");
  }

  const { error } = await supabase.from("attendance_session_teachers").insert({
    session_id: parsed.data.session_id,
    teacher_id: parsed.data.teacher_id,
    school_id: schoolId,
    granted_by: context.user.id,
  });

  if (error && error.code !== "23505") {
    console.error("[attendance] Could not authorise teacher", error.code);
    return errorState("Could not authorise that teacher for this session.");
  }

  revalidateAttendance(parsed.data.session_id);

  return successState("Teacher authorised for this attendance session.");
}

export async function revokeSessionTeacherAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const client = await getSchoolClient();
  if (!client.context.dashboardRoles.includes("administrator")) {
    return errorState("Only a school administrator can revoke attendance access.");
  }

  const sessionId = String(formData.get("session_id") ?? "").trim();
  const teacherId = String(formData.get("teacher_id") ?? "").trim();

  if (!sessionId || !teacherId) {
    return errorState("Choose the teacher access to revoke.");
  }

  const { error } = await client.supabase
    .from("attendance_session_teachers")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("session_id", sessionId)
    .eq("teacher_id", teacherId);

  if (error) {
    console.error("[attendance] Could not revoke teacher", error.code);
    return errorState("Could not revoke that teacher's access.");
  }

  revalidateAttendance(sessionId);

  return successState("Teacher access revoked.");
}
