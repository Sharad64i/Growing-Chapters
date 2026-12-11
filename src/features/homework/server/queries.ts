import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  getParentPortalContext,
  getVerifiedLinkedStudent,
} from "@/features/parents/server/queries";
import type { HomeworkFilters } from "@/features/homework/schemas/homework";
import { getSchoolClient } from "@/lib/school-context";
import type {
  AcademicYearRow,
  ClassRow,
  Database,
  HomeworkRow,
  HomeworkSubmissionRow,
  SectionRow,
  SubjectRow,
} from "@/types/database";

export type HomeworkRecord = HomeworkRow & {
  className: string;
  sectionName: string | null;
  subjectName: string | null;
  teacherName: string | null;
  academicYearName: string;
  canManage: boolean;
};

export type HomeworkSubmissionRecord = HomeworkSubmissionRow & {
  studentName: string;
};

export type HomeworkOptions = {
  years: AcademicYearRow[];
  classes: ClassRow[];
  sections: SectionRow[];
  subjects: SubjectRow[];
  currentYear: AcademicYearRow | null;
  teacherId: string | null;
};

type Lookups = {
  classById: Map<string, ClassRow>;
  sectionById: Map<string, SectionRow>;
  subjectById: Map<string, SubjectRow>;
  yearById: Map<string, AcademicYearRow>;
};

async function loadLookups(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<Lookups> {
  const [classes, sections, subjects, years] = await Promise.all([
    supabase.from("classes").select("*").eq("school_id", schoolId),
    supabase.from("sections").select("*").eq("school_id", schoolId),
    supabase.from("subjects").select("*").eq("school_id", schoolId),
    supabase.from("academic_years").select("*").eq("school_id", schoolId),
  ]);

  return {
    classById: new Map((classes.data ?? []).map((row) => [row.id, row])),
    sectionById: new Map((sections.data ?? []).map((row) => [row.id, row])),
    subjectById: new Map((subjects.data ?? []).map((row) => [row.id, row])),
    yearById: new Map((years.data ?? []).map((row) => [row.id, row])),
  };
}

async function attachRelations(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  rows: HomeworkRow[],
  lookups: Lookups,
  currentTeacherId: string | null,
): Promise<HomeworkRecord[]> {
  const teacherIds = [
    ...new Set(
      rows
        .map((row) => row.teacher_id)
        .filter((value): value is string => Boolean(value)),
    ),
  ];

  const teacherNames = new Map<string, string>();

  if (teacherIds.length > 0) {
    const { data } = await supabase
      .from("teachers")
      .select("id, first_name, last_name")
      .eq("school_id", schoolId)
      .in("id", teacherIds);

    for (const teacher of data ?? []) {
      teacherNames.set(
        teacher.id,
        `${teacher.first_name} ${teacher.last_name}`.trim(),
      );
    }
  }

  return rows.map((row) => {
    const subject = row.subject_id
      ? lookups.subjectById.get(row.subject_id)
      : undefined;

    return {
      ...row,
      className: lookups.classById.get(row.class_id)?.name ?? "Class",
      sectionName: row.section_id
        ? (lookups.sectionById.get(row.section_id)?.name ?? null)
        : null,
      subjectName: subject?.name ?? null,
      teacherName: row.teacher_id
        ? (teacherNames.get(row.teacher_id) ?? null)
        : null,
      academicYearName:
        lookups.yearById.get(row.academic_year_id)?.name ?? "Academic year",
      canManage: Boolean(
        currentTeacherId && row.teacher_id === currentTeacherId,
      ),
    };
  });
}

async function currentTeacherId(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<string | null> {
  const { data, error } = await supabase.rpc("current_teacher_id", {
    target_school_id: schoolId,
  });

  if (error) return null;

  return data ?? null;
}

async function listVisibleHomeworks(
  filters: HomeworkFilters = {},
): Promise<HomeworkRecord[]> {
  const { supabase, schoolId, context } = await getSchoolClient();
  const teacherId = await currentTeacherId(supabase, schoolId);

  let query = supabase
    .from("homeworks")
    .select("*")
    .eq("school_id", schoolId)
    .order("due_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (filters.academic_year_id) {
    query = query.eq("academic_year_id", filters.academic_year_id);
  }
  if (filters.class_id) query = query.eq("class_id", filters.class_id);
  if (filters.section_id) query = query.eq("section_id", filters.section_id);
  if (filters.subject_id) query = query.eq("subject_id", filters.subject_id);
  if (filters.search) {
    query = query.ilike("title", `%${filters.search}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[homework] List failed", error.code);
    return [];
  }

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const lookups = await loadLookups(supabase, schoolId);
  const records = await attachRelations(
    supabase,
    schoolId,
    rows,
    lookups,
    teacherId,
  );

  if (context.dashboardRoles.includes("administrator")) {
    return records.map((record) => ({ ...record, canManage: true }));
  }

  return records;
}

export async function listManagerHomeworks(
  filters: HomeworkFilters = {},
): Promise<HomeworkRecord[]> {
  return listVisibleHomeworks(filters);
}

export async function listTeacherHomeworks(
  filters: HomeworkFilters = {},
): Promise<HomeworkRecord[]> {
  return listVisibleHomeworks(filters);
}

export async function listStudentHomeworks(): Promise<HomeworkRecord[]> {
  return listVisibleHomeworks();
}

async function resolveCurrentEnrollment(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  studentId: string,
): Promise<{ academicYearId: string | null; classId: string | null; sectionId: string | null }> {
  const { data } = await supabase
    .from("student_enrollments")
    .select("academic_year_id, class_id, section_id, status")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .in("status", ["enrolled", "promoted", "repeated"])
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (data) {
    return {
      academicYearId: data.academic_year_id,
      classId: data.class_id,
      sectionId: data.section_id,
    };
  }

  const { data: student } = await supabase
    .from("students")
    .select("class_id, section_id")
    .eq("school_id", schoolId)
    .eq("id", studentId)
    .maybeSingle();

  return {
    academicYearId: null,
    classId: student?.class_id ?? null,
    sectionId: student?.section_id ?? null,
  };
}

export async function listParentHomeworks(
  studentId: string,
  filters: HomeworkFilters = {},
): Promise<HomeworkRecord[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];

  const { supabase, schoolId } = await getSchoolClient();
  const enrollment = await resolveCurrentEnrollment(supabase, schoolId, studentId);
  if (!enrollment.classId) return [];

  const homeworks = await listVisibleHomeworks({
    ...filters,
    class_id: enrollment.classId,
    academic_year_id: enrollment.academicYearId ?? filters.academic_year_id,
  });

  return homeworks.filter(
    (homework) =>
      homework.section_id === null ||
      enrollment.sectionId === null ||
      homework.section_id === enrollment.sectionId,
  );
}

export async function getHomework(
  homeworkId: string,
): Promise<HomeworkRecord | null> {
  const { supabase, schoolId } = await getSchoolClient();
  const teacherId = await currentTeacherId(supabase, schoolId);

  const { data } = await supabase
    .from("homeworks")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", homeworkId)
    .maybeSingle();

  if (!data) return null;

  const lookups = await loadLookups(supabase, schoolId);
  const [record] = await attachRelations(
    supabase,
    schoolId,
    [data],
    lookups,
    teacherId,
  );

  return record
    ? {
        ...record,
        canManage: record.canManage || (await isManager(supabase, schoolId)),
      }
    : null;
}

async function isManager(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<boolean> {
  const { data } = await supabase.rpc("can_manage_school", {
    target_school_id: schoolId,
  });

  return Boolean(data);
}

export async function getHomeworkOptions(): Promise<HomeworkOptions> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const [yearsResult, classesResult, sectionsResult, subjectsResult, teacherId] =
    await Promise.all([
      supabase
        .from("academic_years")
        .select("*")
        .eq("school_id", schoolId)
        .order("start_date", { ascending: false }),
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
        .from("subjects")
        .select("*")
        .eq("school_id", schoolId)
        .order("name", { ascending: true }),
      currentTeacherId(supabase, schoolId),
    ]);

  const years = yearsResult.data ?? [];
  const currentYear = years.find((year) => year.is_current) ?? years[0] ?? null;
  const isManager = context.dashboardRoles.includes("administrator");

  if (isManager || !teacherId) {
    return {
      years,
      classes: classesResult.data ?? [],
      sections: sectionsResult.data ?? [],
      subjects: subjectsResult.data ?? [],
      currentYear,
      teacherId,
    };
  }

  const { data: assignments } = await supabase
    .from("teacher_class_assignments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("teacher_id", teacherId);

  const { data: subjectAssignments } = await supabase
    .from("teacher_subject_assignments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("teacher_id", teacherId);

  const yearIds = new Set((assignments ?? []).map((row) => row.academic_year_id));
  const classIds = new Set((assignments ?? []).map((row) => row.class_id));
  const subjectIds = new Set<string>();

  for (const assignment of assignments ?? []) {
    if (assignment.subject_id) subjectIds.add(assignment.subject_id);
  }
  for (const assignment of subjectAssignments ?? []) {
    subjectIds.add(assignment.subject_id);
  }

  const allowedSections = new Set(
    (assignments ?? [])
      .map((row) => row.section_id)
      .filter((value): value is string => Boolean(value)),
  );
  const classWideYearIds = new Set(
    (assignments ?? [])
      .filter((row) => row.section_id === null)
      .map((row) => `${row.class_id}:${row.academic_year_id}`),
  );

  return {
    years: years.filter((year) => yearIds.has(year.id)),
    classes: (classesResult.data ?? []).filter((row) => classIds.has(row.id)),
    sections: (sectionsResult.data ?? []).filter(
      (section) =>
        allowedSections.has(section.id) ||
        classWideYearIds.has(`${section.class_id}:${section.academic_year_id}`),
    ),
    subjects: (subjectsResult.data ?? []).filter((row) => subjectIds.has(row.id)),
    currentYear: currentYear && yearIds.has(currentYear.id) ? currentYear : null,
    teacherId,
  };
}

export async function listParentHomeworkChildren(): Promise<
  Array<{ id: string; name: string }>
> {
  const portal = await getParentPortalContext();
  if (!portal) return [];

  return portal.linkedStudents.map((student) => ({
    id: student.id,
    name: `${student.first_name} ${student.last_name}`.trim(),
  }));
}

async function attachStudentNames(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  rows: HomeworkSubmissionRow[],
): Promise<HomeworkSubmissionRecord[]> {
  if (rows.length === 0) return [];

  const studentIds = [...new Set(rows.map((row) => row.student_id))];
  const { data } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .eq("school_id", schoolId)
    .in("id", studentIds);

  const names = new Map(
    (data ?? []).map((student) => [
      student.id,
      `${student.first_name} ${student.last_name}`.trim(),
    ]),
  );

  return rows.map((row) => ({
    ...row,
    studentName: names.get(row.student_id) ?? "Student",
  }));
}

export async function listHomeworkSubmissions(
  homeworkId: string,
): Promise<HomeworkSubmissionRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("homework_submissions")
    .select("*")
    .eq("school_id", schoolId)
    .eq("homework_id", homeworkId)
    .order("submitted_at", { ascending: false });

  return attachStudentNames(supabase, schoolId, data ?? []);
}

export async function listStudentHomeworkSubmissions(
  studentId: string,
): Promise<HomeworkSubmissionRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("homework_submissions")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .order("submitted_at", { ascending: false });

  return attachStudentNames(supabase, schoolId, data ?? []);
}

async function currentStudentId(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("students")
    .select("id")
    .eq("school_id", schoolId)
    .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
    .maybeSingle();

  return data?.id ?? null;
}

export async function getMySubmission(
  homeworkId: string,
): Promise<HomeworkSubmissionRecord | null> {
  const { supabase, schoolId } = await getSchoolClient();
  const studentId = await currentStudentId(supabase, schoolId);
  if (!studentId) return null;

  const { data } = await supabase
    .from("homework_submissions")
    .select("*")
    .eq("school_id", schoolId)
    .eq("homework_id", homeworkId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (!data) return null;

  const [record] = await attachStudentNames(supabase, schoolId, [data]);
  return record ?? null;
}

export type HomeworkDownload = {
  storagePath: string;
  fileName: string | null;
};

export async function getHomeworkDownload(
  homeworkId: string,
): Promise<HomeworkDownload | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("homeworks")
    .select("attachment_path, attachment_name")
    .eq("school_id", schoolId)
    .eq("id", homeworkId)
    .maybeSingle();

  if (!data?.attachment_path) return null;

  return { storagePath: data.attachment_path, fileName: data.attachment_name };
}

export async function getSubmissionDownload(
  submissionId: string,
): Promise<HomeworkDownload | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("homework_submissions")
    .select("attachment_path, attachment_name")
    .eq("school_id", schoolId)
    .eq("id", submissionId)
    .maybeSingle();

  if (!data?.attachment_path) return null;

  return { storagePath: data.attachment_path, fileName: data.attachment_name };
}
