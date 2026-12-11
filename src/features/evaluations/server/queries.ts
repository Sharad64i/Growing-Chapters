import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  getParentPortalContext,
  getVerifiedLinkedStudent,
} from "@/features/parents/server/queries";
import type { EvaluationFilters } from "@/features/evaluations/schemas/evaluation";
import { getCurrentStudentContext } from "@/features/students/server/current-student";
import { getSchoolClient } from "@/lib/school-context";
import type {
  ClassRow,
  Database,
  SectionRow,
  StudentFeedbackRow,
} from "@/types/database";

export type EvaluationRecord = StudentFeedbackRow & {
  studentName: string;
  className: string | null;
  sectionName: string | null;
  canEdit: boolean;
};

export type EvaluationStudentOption = {
  id: string;
  name: string;
  classId: string | null;
  sectionId: string | null;
  className: string | null;
  sectionName: string | null;
};

export type EvaluationStudentOptions = {
  students: EvaluationStudentOption[];
  classes: ClassRow[];
  sections: SectionRow[];
  teacherId: string | null;
};

type Scope = {
  supabase: SupabaseClient<Database>;
  schoolId: string;
  userId: string;
  isManager: boolean;
  teacherId: string | null;
  classes: ClassRow[];
  sections: SectionRow[];
  students: EvaluationStudentOption[];
};

function studentName(first: string, last: string): string {
  return `${first} ${last}`.trim();
}

async function loadScope(): Promise<Scope> {
  const { supabase, schoolId, context } = await getSchoolClient();
  const isManager = context.dashboardRoles.includes("administrator");

  const [teacherIdResult, classesResult, sectionsResult, studentsResult] =
    await Promise.all([
      supabase.rpc("current_teacher_id", { target_school_id: schoolId }),
      supabase
        .from("classes")
        .select("*")
        .eq("school_id", schoolId)
        .order("level", { ascending: true }),
      supabase
        .from("sections")
        .select("*")
        .eq("school_id", schoolId)
        .order("name", { ascending: true }),
      supabase
        .from("students")
        .select("id, first_name, last_name, class_id, section_id")
        .eq("school_id", schoolId)
        .is("deleted_at", null)
        .order("first_name", { ascending: true })
        .limit(1000),
    ]);

  const teacherId = teacherIdResult.data ?? null;
  const classes = classesResult.data ?? [];
  const sections = sectionsResult.data ?? [];
  const classById = new Map(classes.map((row) => [row.id, row]));
  const sectionById = new Map(sections.map((row) => [row.id, row]));

  let students = (studentsResult.data ?? []).map((student) => ({
    id: student.id,
    name: studentName(student.first_name, student.last_name),
    classId: student.class_id,
    sectionId: student.section_id,
    className: student.class_id
      ? (classById.get(student.class_id)?.name ?? null)
      : null,
    sectionName: student.section_id
      ? (sectionById.get(student.section_id)?.name ?? null)
      : null,
  }));

  if (!isManager && teacherId) {
    const { data: assignments } = await supabase
      .from("teacher_class_assignments")
      .select("class_id, section_id")
      .eq("school_id", schoolId)
      .eq("teacher_id", teacherId);

    const allowed = assignments ?? [];
    students = students.filter((student) =>
      allowed.some(
        (assignment) =>
          assignment.class_id === student.classId &&
          (assignment.section_id === null ||
            assignment.section_id === student.sectionId),
      ),
    );
  }

  return {
    supabase,
    schoolId,
    userId: context.user.id,
    isManager,
    teacherId,
    classes,
    sections,
    students,
  };
}

async function attachRecords(
  scope: Scope,
  rows: StudentFeedbackRow[],
): Promise<EvaluationRecord[]> {
  const studentById = new Map(scope.students.map((student) => [student.id, student]));

  return rows.map((row) => {
    const student = studentById.get(row.student_id);

    return {
      ...row,
      studentName: student?.name ?? "Student",
      className: student?.className ?? null,
      sectionName: student?.sectionName ?? null,
      canEdit: scope.isManager || row.created_by === scope.userId,
    };
  });
}

async function listEvaluations(
  filters: EvaluationFilters,
): Promise<EvaluationRecord[]> {
  const scope = await loadScope();

  const filteredStudents = scope.students.filter((student) => {
    if (filters.class_id && student.classId !== filters.class_id) return false;
    if (filters.section_id && student.sectionId !== filters.section_id) {
      return false;
    }
    return true;
  });

  if (filteredStudents.length === 0) return [];

  let query = scope.supabase
    .from("student_feedback")
    .select("*")
    .eq("school_id", scope.schoolId)
    .in(
      "student_id",
      filteredStudents.map((student) => student.id),
    )
    .order("created_at", { ascending: false })
    .limit(300);

  if (filters.category) {
    query = query.eq("category", filters.category);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[evaluations] List failed", error.code);
    return [];
  }

  const records = await attachRecords(scope, data ?? []);

  if (!filters.search) return records;

  const needle = filters.search.toLowerCase();

  return records.filter(
    (record) =>
      record.studentName.toLowerCase().includes(needle) ||
      record.title.toLowerCase().includes(needle),
  );
}

export async function listManagerEvaluations(
  filters: EvaluationFilters = {},
): Promise<EvaluationRecord[]> {
  return listEvaluations(filters);
}

export async function listTeacherEvaluations(
  filters: EvaluationFilters = {},
): Promise<EvaluationRecord[]> {
  return listEvaluations(filters);
}

export async function getEvaluationStudentOptions(): Promise<EvaluationStudentOptions> {
  const scope = await loadScope();

  return {
    students: scope.students,
    classes: scope.classes,
    sections: scope.sections,
    teacherId: scope.teacherId,
  };
}

export async function getEvaluationRecord(
  evaluationId: string,
): Promise<EvaluationRecord | null> {
  const scope = await loadScope();

  const { data } = await scope.supabase
    .from("student_feedback")
    .select("*")
    .eq("school_id", scope.schoolId)
    .eq("id", evaluationId)
    .maybeSingle();

  if (!data) return null;

  const [record] = await attachRecords(scope, [data]);
  return record ?? null;
}

async function feedbackForStudent(
  studentId: string,
  className: string | null,
  sectionName: string | null,
  studentNameValue: string,
): Promise<EvaluationRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("student_feedback")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .eq("visible_to_parent", true)
    .order("created_at", { ascending: false })
    .limit(100);

  return (data ?? []).map((row) => ({
    ...row,
    studentName: studentNameValue,
    className,
    sectionName,
    canEdit: false,
  }));
}

export async function listStudentEvaluations(): Promise<EvaluationRecord[]> {
  const context = await getCurrentStudentContext();
  if (!context) return [];

  return feedbackForStudent(
    context.student.id,
    context.className,
    context.sectionName,
    studentName(context.student.first_name, context.student.last_name),
  );
}

export async function listParentEvaluations(
  studentId: string,
): Promise<EvaluationRecord[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];

  return feedbackForStudent(
    verified.student.id,
    verified.student.className,
    verified.student.sectionName,
    studentName(verified.student.first_name, verified.student.last_name),
  );
}

export async function listParentEvaluationChildren(): Promise<
  Array<{ id: string; name: string }>
> {
  const portal = await getParentPortalContext();
  if (!portal) return [];

  return portal.linkedStudents.map((student) => ({
    id: student.id,
    name: studentName(student.first_name, student.last_name),
  }));
}
