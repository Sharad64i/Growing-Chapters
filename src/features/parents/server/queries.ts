import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import { rolesCan } from "@/lib/auth/permissions";
import type {
  GuardianRow,
  ParentMessageRow,
  SchoolAnnouncementRow,
  StudentAssignmentRow,
  StudentAttendanceRow,
  StudentFeedbackRow,
  StudentResultRow,
  StudentRow,
} from "@/types/database";

export type LinkedStudent = StudentRow & {
  relationship: string;
  isPrimary: boolean;
  className: string | null;
  sectionName: string | null;
};

export type ParentPortalContext = {
  guardian: GuardianRow;
  linkedStudents: LinkedStudent[];
};

export async function getParentPortalContext(): Promise<ParentPortalContext | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: guardian } = await supabase
    .from("guardians")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (!guardian) return null;

  const { data: links } = await supabase
    .from("student_guardians")
    .select("student_id, relationship, is_primary")
    .eq("school_id", schoolId)
    .eq("guardian_id", guardian.id);

  const studentIds = (links ?? []).map((l) => l.student_id);
  if (studentIds.length === 0) {
    return { guardian, linkedStudents: [] };
  }

  const [{ data: students, error: studentsError }, { data: classes }, { data: sections }] =
    await Promise.all([
      supabase
        .from("students")
        .select("*")
        .eq("school_id", schoolId)
        .in("id", studentIds)
        .is("deleted_at", null),
      supabase.from("classes").select("id,name").eq("school_id", schoolId),
      supabase.from("sections").select("id,name").eq("school_id", schoolId),
    ]);

  if (studentsError) {
    // Fail closed: do not expose partial/guessed access on query failure.
    return { guardian, linkedStudents: [] };
  }

  const classById = new Map((classes ?? []).map((c) => [c.id, c.name]));
  const sectionById = new Map((sections ?? []).map((s) => [s.id, s.name]));
  const linkByStudent = new Map((links ?? []).map((l) => [l.student_id, l]));

  const linkedStudents: LinkedStudent[] = (students ?? []).map((student) => {
    const link = linkByStudent.get(student.id);
    return {
      ...student,
      relationship: link?.relationship ?? "guardian",
      isPrimary: link?.is_primary ?? false,
      className: student.class_id ? (classById.get(student.class_id) ?? null) : null,
      sectionName: student.section_id ? (sectionById.get(student.section_id) ?? null) : null,
    };
  });

  return { guardian, linkedStudents };
}

/**
 * Verifies the signed-in guardian is linked to the requested student in the
 * current school. Returns null when there is no verified link.
 */
export async function getVerifiedLinkedStudent(
  studentId: string,
): Promise<{ guardian: GuardianRow; student: LinkedStudent } | null> {
  const portal = await getParentPortalContext();
  if (!portal) return null;

  const student = portal.linkedStudents.find((s) => s.id === studentId);
  if (!student) return null;

  return { guardian: portal.guardian, student };
}

export type AnnouncementAudience = "all" | "parents" | "students" | "staff";

export async function listAnnouncements(
  audiences: AnnouncementAudience[] = ["all"],
): Promise<SchoolAnnouncementRow[]> {
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("school_announcements")
    .select("*")
    .eq("school_id", schoolId)
    .in("audience", audiences)
    .order("published_at", { ascending: false })
    .limit(20);
  return data ?? [];
}

export async function listMessagesForGuardian(): Promise<ParentMessageRow[]> {
  const portal = await getParentPortalContext();
  if (!portal) return [];
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("parent_messages")
    .select("*")
    .eq("school_id", schoolId)
    .eq("guardian_id", portal.guardian.id)
    .order("created_at", { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function listAttendanceForStudent(
  studentId: string,
): Promise<StudentAttendanceRow[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("student_attendance")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .order("attendance_date", { ascending: false })
    .limit(60);
  return data ?? [];
}

export async function listResultsForStudent(
  studentId: string,
): Promise<StudentResultRow[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("student_results")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(100);
  return data ?? [];
}

export async function listFeedbackForStudent(
  studentId: string,
): Promise<StudentFeedbackRow[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("student_feedback")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .eq("visible_to_parent", true)
    .order("created_at", { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function listAssignmentsForStudent(
  studentId: string,
): Promise<StudentAssignmentRow[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];
  const { supabase, schoolId } = await getSchoolClient();

  // Include assignments directly for the student and class-level assignments.
  const { data: direct } = await supabase
    .from("student_assignments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .order("due_date", { ascending: false })
    .limit(50);

  let classAssignments: StudentAssignmentRow[] = [];
  if (verified.student.class_id) {
    const { data } = await supabase
      .from("student_assignments")
      .select("*")
      .eq("school_id", schoolId)
      .eq("class_id", verified.student.class_id)
      .is("student_id", null)
      .order("due_date", { ascending: false })
      .limit(50);
    classAssignments = data ?? [];
  }

  const byId = new Map<string, StudentAssignmentRow>();
  for (const row of [...(direct ?? []), ...classAssignments]) byId.set(row.id, row);
  return [...byId.values()].sort((a, b) => (b.due_date ?? "").localeCompare(a.due_date ?? ""));
}

/* Admin-side guardian directory */
export type GuardianDirectoryItem = GuardianRow & { linkedStudentsCount: number };

export async function listGuardiansForAdmin(): Promise<GuardianDirectoryItem[]> {
  const { supabase, schoolId, context } = await getSchoolClient();
  if (!rolesCan(context.dashboardRoles, "students.manage")) return [];

  const { data: guardians } = await supabase
    .from("guardians")
    .select("*")
    .eq("school_id", schoolId)
    .order("last_name", { ascending: true });

  const { data: links } = await supabase
    .from("student_guardians")
    .select("guardian_id")
    .eq("school_id", schoolId);

  const countByGuardian = new Map<string, number>();
  for (const link of links ?? []) {
    countByGuardian.set(link.guardian_id, (countByGuardian.get(link.guardian_id) ?? 0) + 1);
  }

  return (guardians ?? []).map((g) => ({
    ...g,
    linkedStudentsCount: countByGuardian.get(g.id) ?? 0,
  }));
}

export async function getGuardianProfileForAdmin(guardianId: string) {
  const { supabase, schoolId, context } = await getSchoolClient();
  if (!rolesCan(context.dashboardRoles, "students.manage")) return null;

  const { data: guardian } = await supabase
    .from("guardians")
    .select("*")
    .eq("id", guardianId)
    .eq("school_id", schoolId)
    .maybeSingle();
  if (!guardian) return null;

  const { data: links } = await supabase
    .from("student_guardians")
    .select("id, student_id, relationship, is_primary, is_emergency_contact")
    .eq("school_id", schoolId)
    .eq("guardian_id", guardianId);

  const studentIds = (links ?? []).map((l) => l.student_id);
  const { data: students } = studentIds.length
    ? await supabase.from("students").select("id,first_name,last_name,admission_number").eq("school_id", schoolId).in("id", studentIds)
    : { data: [] as { id: string; first_name: string; last_name: string; admission_number: string }[] };

  const studentById = new Map((students ?? []).map((s) => [s.id, s]));
  const linkedStudents = (links ?? []).flatMap((l) => {
    const s = studentById.get(l.student_id);
    if (!s) return [];
    return [{ linkId: l.id, ...s, relationship: l.relationship, isPrimary: l.is_primary, isEmergencyContact: l.is_emergency_contact }];
  });

  return { guardian, linkedStudents };
}

export async function getStudentsForGuardianLinking() {
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("students")
    .select("id,first_name,last_name,admission_number")
    .eq("school_id", schoolId)
    .is("deleted_at", null)
    .order("last_name", { ascending: true })
    .limit(500);
  return data ?? [];
}
