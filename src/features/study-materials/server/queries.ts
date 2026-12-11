import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  getParentPortalContext,
  getVerifiedLinkedStudent,
} from "@/features/parents/server/queries";
import type { StudyMaterialFilters } from "@/features/study-materials/schemas/study-material";
import { getSchoolClient } from "@/lib/school-context";
import type {
  AcademicYearRow,
  ClassRow,
  Database,
  SectionRow,
  StudyMaterialRow,
  SubjectRow,
} from "@/types/database";

export type StudyMaterialRecord = StudyMaterialRow & {
  className: string;
  sectionName: string | null;
  subjectName: string | null;
  subjectCode: string | null;
  teacherName: string | null;
  academicYearName: string;
  canManage: boolean;
};

export type StudyMaterialOptions = {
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

/**
 * Signed URLs are created after the rows have passed RLS. The bucket stays
 * private, so a URL that leaked would still expire within minutes and never
 * grants a listable path.
 */
async function attachRelations(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  rows: StudyMaterialRow[],
  lookups: Lookups,
  currentTeacherId: string | null,
): Promise<StudyMaterialRecord[]> {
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
      subjectCode: subject?.code ?? null,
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

async function listVisibleMaterials(
  filters: StudyMaterialFilters = {},
): Promise<StudyMaterialRecord[]> {
  const { supabase, schoolId, context } = await getSchoolClient();
  const teacherId = await currentTeacherId(supabase, schoolId);

  let query = supabase
    .from("study_materials")
    .select("*")
    .eq("school_id", schoolId)
    .order("published_at", { ascending: false, nullsFirst: false })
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
    console.error("[study-materials] List failed", error.code);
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

  // Managers see every material, including other authors' rows, so the
  // management flag is granted explicitly rather than by ownership alone.
  if (context.dashboardRoles.includes("administrator")) {
    return records.map((record) => ({ ...record, canManage: true }));
  }

  return records;
}

export async function listManagerStudyMaterials(
  filters: StudyMaterialFilters = {},
): Promise<StudyMaterialRecord[]> {
  return listVisibleMaterials(filters);
}

export async function listTeacherStudyMaterials(
  filters: StudyMaterialFilters = {},
): Promise<StudyMaterialRecord[]> {
  return listVisibleMaterials(filters);
}

export async function listStudentStudyMaterials(
  filters: StudyMaterialFilters = {},
): Promise<StudyMaterialRecord[]> {
  return listVisibleMaterials(filters);
}

async function resolveCurrentEnrollment(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  studentId: string,
): Promise<{
  academicYearId: string | null;
  classId: string | null;
  sectionId: string | null;
}> {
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

/**
 * Parents only ever see material for the verified child they selected, even
 * though RLS would allow every linked child in one query.
 */
export async function listParentStudyMaterials(
  studentId: string,
  filters: StudyMaterialFilters = {},
): Promise<StudyMaterialRecord[]> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return [];

  const { supabase, schoolId } = await getSchoolClient();
  const enrollment = await resolveCurrentEnrollment(supabase, schoolId, studentId);
  if (!enrollment.classId) return [];

  const materials = await listVisibleMaterials({
    ...filters,
    class_id: enrollment.classId,
    academic_year_id: enrollment.academicYearId ?? filters.academic_year_id,
  });

  return materials.filter(
    (material) =>
      material.section_id === null ||
      enrollment.sectionId === null ||
      material.section_id === enrollment.sectionId,
  );
}

export async function getStudyMaterial(
  materialId: string,
): Promise<StudyMaterialRecord | null> {
  const { supabase, schoolId } = await getSchoolClient();
  const teacherId = await currentTeacherId(supabase, schoolId);

  const { data } = await supabase
    .from("study_materials")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", materialId)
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

export async function getStudyMaterialOptions(): Promise<StudyMaterialOptions> {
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

  // Teachers can only publish to classes they actually teach. The database
  // enforces the same rule; narrowing the options keeps the form honest.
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

export async function listParentStudyMaterialChildren(): Promise<
  Array<{ id: string; name: string }>
> {
  const portal = await getParentPortalContext();
  if (!portal) return [];

  return portal.linkedStudents.map((student) => ({
    id: student.id,
    name: `${student.first_name} ${student.last_name}`.trim(),
  }));
}

export type StudyMaterialDownload = {
  storagePath: string;
  fileName: string | null;
};

/**
 * Resolves the storage object for a download. The select runs with the caller's
 * own client, so row level security decides whether they may see the material
 * at all before the server creates a signed URL.
 */
export async function getStudyMaterialDownload(
  materialId: string,
): Promise<StudyMaterialDownload | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("study_materials")
    .select("storage_path, file_name")
    .eq("school_id", schoolId)
    .eq("id", materialId)
    .maybeSingle();

  if (!data?.storage_path) return null;

  return { storagePath: data.storage_path, fileName: data.file_name };
}
