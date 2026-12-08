import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { TeacherListFilters } from "@/features/teachers/server/filters";
import { getSchoolClient } from "@/lib/school-context";
import type {
  AcademicYearRow,
  ClassRow,
  Database,
  SectionRow,
  SubjectRow,
  TeacherClassAssignmentRow,
  TeacherRow,
  TeacherSubjectAssignmentRow,
} from "@/types/database";

export type { TeacherListFilters };

export const PAGE_SIZE = 10;

export type TeacherRecord = TeacherRow & {
  fullName: string;
};

export type TeacherPage = {
  items: TeacherRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type TeacherAssignmentOptions = {
  subjects: SubjectRow[];
  classes: ClassRow[];
  sections: SectionRow[];
  years: AcademicYearRow[];
  currentYear: AcademicYearRow | null;
};

export type TeacherSubjectAssignment = TeacherSubjectAssignmentRow & {
  subjectName: string;
  subjectCode: string;
  academicYearName: string;
};

export type TeacherClassAssignment = TeacherClassAssignmentRow & {
  className: string;
  sectionName: string | null;
  subjectName: string | null;
  academicYearName: string;
};

export type TeacherProfile = {
  teacher: TeacherRow;
  subjectAssignments: TeacherSubjectAssignment[];
  classAssignments: TeacherClassAssignment[];
};

function cleanSearch(value: string | undefined): string | null {
  if (!value) {
    return null;
  }

  const cleaned = value
    .trim()
    .replace(/[%,()\\]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80);

  return cleaned.length > 0 ? cleaned : null;
}

export async function listTeachers(
  filters: TeacherListFilters = {},
): Promise<TeacherPage> {
  const { supabase, schoolId } = await getSchoolClient();

  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("teachers")
    .select("*", { count: "exact" })
    .eq("school_id", schoolId)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .range(from, to);

  const search = cleanSearch(filters.search);

  if (search) {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,employee_number.ilike.%${search}%,email.ilike.%${search}%`,
    );
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("[teachers] Could not load teachers", error.code);
    return {
      items: [],
      total: 0,
      page,
      pageSize: PAGE_SIZE,
      totalPages: 0,
    };
  }

  const items = (data ?? []).map((teacher) => ({
    ...teacher,
    fullName: `${teacher.first_name} ${teacher.last_name}`.trim(),
  }));

  const total = count ?? items.length;

  return {
    items,
    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getTeacherProfile(
  teacherId: string,
): Promise<TeacherProfile | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data: teacher, error } = await supabase
    .from("teachers")
    .select("*")
    .eq("id", teacherId)
    .eq("school_id", schoolId)
    .maybeSingle();

  if (error) {
    console.error("[teachers] Could not load teacher", error.code);
    return null;
  }

  if (!teacher) {
    return null;
  }

  const [subjectAssignmentsResult, classAssignmentsResult, lookups] =
    await Promise.all([
      supabase
        .from("teacher_subject_assignments")
        .select("*")
        .eq("school_id", schoolId)
        .eq("teacher_id", teacherId),
      supabase
        .from("teacher_class_assignments")
        .select("*")
        .eq("school_id", schoolId)
        .eq("teacher_id", teacherId),
      loadLookups(supabase, schoolId),
    ]);

  const subjectAssignments: TeacherSubjectAssignment[] = (
    subjectAssignmentsResult.data ?? []
  ).map((assignment) => {
    const subject = lookups.subjectById.get(assignment.subject_id);
    const year = lookups.yearById.get(assignment.academic_year_id);

    return {
      ...assignment,
      subjectName: subject?.name ?? "Unknown subject",
      subjectCode: subject?.code ?? "â€”",
      academicYearName: year?.name ?? "Unknown year",
    };
  });

  const classAssignments: TeacherClassAssignment[] = (
    classAssignmentsResult.data ?? []
  ).map((assignment) => ({
    ...assignment,
    className:
      lookups.classById.get(assignment.class_id)?.name ?? "Unknown class",
    sectionName: assignment.section_id
      ? (lookups.sectionById.get(assignment.section_id)?.name ?? null)
      : null,
    subjectName: assignment.subject_id
      ? (lookups.subjectById.get(assignment.subject_id)?.name ?? null)
      : null,
    academicYearName:
      lookups.yearById.get(assignment.academic_year_id)?.name ?? "Unknown year",
  }));

  return { teacher, subjectAssignments, classAssignments };
}

type Lookups = {
  subjectById: Map<string, SubjectRow>;
  classById: Map<string, ClassRow>;
  sectionById: Map<string, SectionRow>;
  yearById: Map<string, AcademicYearRow>;
};

async function loadLookups(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<Lookups> {
  const [subjects, classes, sections, years] = await Promise.all([
    supabase.from("subjects").select("*").eq("school_id", schoolId),
    supabase.from("classes").select("*").eq("school_id", schoolId),
    supabase.from("sections").select("*").eq("school_id", schoolId),
    supabase.from("academic_years").select("*").eq("school_id", schoolId),
  ]);

  return {
    subjectById: new Map((subjects.data ?? []).map((row) => [row.id, row])),
    classById: new Map((classes.data ?? []).map((row) => [row.id, row])),
    sectionById: new Map((sections.data ?? []).map((row) => [row.id, row])),
    yearById: new Map((years.data ?? []).map((row) => [row.id, row])),
  };
}

export async function getTeacherAssignmentOptions(): Promise<TeacherAssignmentOptions> {
  const { supabase, schoolId } = await getSchoolClient();

  const [subjectsResult, classesResult, sectionsResult, yearsResult] =
    await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .eq("school_id", schoolId)
        .order("name", { ascending: true }),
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
        .from("academic_years")
        .select("*")
        .eq("school_id", schoolId)
        .order("start_date", { ascending: false }),
    ]);

  const years = yearsResult.data ?? [];
  const currentYear = years.find((year) => year.is_current) ?? years[0] ?? null;

  return {
    subjects: subjectsResult.data ?? [],
    classes: classesResult.data ?? [],
    sections: sectionsResult.data ?? [],
    years,
    currentYear,
  };
}

export async function getCurrentTeacherProfile(): Promise<TeacherProfile | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: teacher } = await supabase
    .from("teachers")
    .select("id")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (!teacher) {
    return null;
  }

  return getTeacherProfile(teacher.id);
}

export type TeacherPortalScope = {
  teacher: TeacherRow;
  classSectionPairs: Array<{ classId: string; sectionId: string | null }>;
  classTeacherPairs: Array<{ classId: string; sectionId: string | null }>;
  subjectIds: string[];
  hasAssignments: boolean;
};

export async function getCurrentTeacherPortalScope(): Promise<TeacherPortalScope | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: teacher } = await supabase
    .from("teachers")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (!teacher) return null;

  const [{ data: classAssignments }, { data: subjectAssignments }] = await Promise.all([
    supabase
      .from("teacher_class_assignments")
      .select("class_id, section_id, subject_id, is_class_teacher")
      .eq("school_id", schoolId)
      .eq("teacher_id", teacher.id),
    supabase
      .from("teacher_subject_assignments")
      .select("subject_id")
      .eq("school_id", schoolId)
      .eq("teacher_id", teacher.id),
  ]);

  const classSectionPairs = (classAssignments ?? []).map((a) => ({ classId: a.class_id, sectionId: a.section_id }));
  const classTeacherPairs = (classAssignments ?? []).filter((a) => a.is_class_teacher).map((a) => ({ classId: a.class_id, sectionId: a.section_id }));
  const subjectIds = [...new Set([...(subjectAssignments ?? []).map((a) => a.subject_id), ...(classAssignments ?? []).map((a) => a.subject_id).filter((id): id is string => Boolean(id))])];

  return {
    teacher,
    classSectionPairs,
    classTeacherPairs,
    subjectIds,
    hasAssignments: classSectionPairs.length > 0 || subjectIds.length > 0,
  };
}

export { teacherCanAccessStudent } from "@/features/teachers/server/scope";
