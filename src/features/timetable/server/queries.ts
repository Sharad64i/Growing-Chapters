import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getSchoolClient } from "@/lib/school-context";
import { getVerifiedLinkedStudent } from "@/features/parents/server/queries";
import type {
  AcademicYearRow,
  ClassRow,
  Database,
  SectionRow,
  StudentEnrollmentRow,
  StudentRow,
  SubjectRow,
  TeacherRow,
  TimetableEntryRow,
  TimetableEntryWithRelations,
} from "@/types/database";

export type { TimetableEntryRow, TimetableEntryWithRelations };

export type TimetableOptionSet = {
  years: AcademicYearRow[];
  currentYear: AcademicYearRow | null;
  classes: ClassRow[];
  sections: SectionRow[];
  subjects: SubjectRow[];
  teachers: TeacherRow[];
};

export type TimetableEntryFilters = {
  academic_year_id?: string;
  class_id?: string;
  section_id?: string;
  teacher_id?: string;
  day_of_week?: number;
  from_date?: string;
  to_date?: string;
};

export type TeacherTimetableResult = {
  teacher: TeacherRow;
  entries: TimetableEntryWithRelations[];
};

export type StudentTimetableResult = {
  student: StudentRow;
  enrollment: StudentEnrollmentRow | null;
  entries: TimetableEntryWithRelations[];
};

async function loadTimetableLookups(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<{
  classById: Map<string, ClassRow>;
  sectionById: Map<string, SectionRow>;
  subjectById: Map<string, SubjectRow>;
  teacherById: Map<string, TeacherRow>;
  yearById: Map<string, AcademicYearRow>;
}> {
  const [classes, sections, subjects, teachers, years] = await Promise.all([
    supabase.from("classes").select("*").eq("school_id", schoolId),
    supabase.from("sections").select("*").eq("school_id", schoolId),
    supabase.from("subjects").select("*").eq("school_id", schoolId),
    supabase.from("teachers").select("*").eq("school_id", schoolId),
    supabase.from("academic_years").select("*").eq("school_id", schoolId),
  ]);

  return {
    classById: new Map((classes.data ?? []).map((entry) => [entry.id, entry])),
    sectionById: new Map((sections.data ?? []).map((entry) => [entry.id, entry])),
    subjectById: new Map((subjects.data ?? []).map((entry) => [entry.id, entry])),
    teacherById: new Map((teachers.data ?? []).map((entry) => [entry.id, entry])),
    yearById: new Map((years.data ?? []).map((entry) => [entry.id, entry])),
  };
}

export async function getTimetableOptions(): Promise<TimetableOptionSet> {
  const { supabase, schoolId } = await getSchoolClient();

  const [yearsResult, classesResult, sectionsResult, subjectsResult, teachersResult] =
    await Promise.all([
      supabase
        .from("academic_years")
        .select("*")
        .eq("school_id", schoolId)
        .order("start_date", { ascending: false }),
      supabase.from("classes").select("*").eq("school_id", schoolId).order("level", { ascending: true }),
      supabase.from("sections").select("*").eq("school_id", schoolId).order("name", { ascending: true }),
      supabase.from("subjects").select("*").eq("school_id", schoolId).order("name", { ascending: true }),
      supabase
        .from("teachers")
        .select("*")
        .eq("school_id", schoolId)
        .order("last_name", { ascending: true })
        .order("first_name", { ascending: true }),
    ]);

  const years = yearsResult.data ?? [];
  const currentYear = years.find((year) => year.is_current) ?? years[0] ?? null;

  return {
    years,
    currentYear,
    classes: classesResult.data ?? [],
    sections: sectionsResult.data ?? [],
    subjects: subjectsResult.data ?? [],
    teachers: teachersResult.data ?? [],
  };
}

function mapEntry(
  entry: TimetableEntryRow,
  lookups: {
    classById: Map<string, ClassRow>;
    sectionById: Map<string, SectionRow>;
    subjectById: Map<string, SubjectRow>;
    teacherById: Map<string, TeacherRow>;
    yearById: Map<string, AcademicYearRow>;
  },
): TimetableEntryWithRelations {
  const section = lookups.sectionById.get(entry.section_id);
  const subject = lookups.subjectById.get(entry.subject_id);
  const teacher = lookups.teacherById.get(entry.teacher_id);
  const year = lookups.yearById.get(entry.academic_year_id);

  return {
    ...entry,
    className: lookups.classById.get(entry.class_id)?.name ?? "Class",
    sectionName: section?.name ?? null,
    subjectName: subject?.name ?? "Subject",
    subjectCode: subject?.code ?? "—",
    teacherName: teacher
      ? `${teacher.first_name} ${teacher.last_name}`.trim()
      : "Teacher",
    academicYearName: year?.name ?? "Academic year",
  };
}

export async function listTimetableEntries(
  filters: TimetableEntryFilters = {},
): Promise<TimetableEntryWithRelations[]> {
  const { supabase, schoolId } = await getSchoolClient();

  let query = supabase
    .from("timetable_entries")
    .select("*")
    .eq("school_id", schoolId)
    .order("day_of_week", { ascending: true })
    .order("period_number", { ascending: true });

  if (filters.academic_year_id) query = query.eq("academic_year_id", filters.academic_year_id);
  if (filters.class_id) query = query.eq("class_id", filters.class_id);
  if (filters.section_id) query = query.eq("section_id", filters.section_id);
  if (filters.teacher_id) query = query.eq("teacher_id", filters.teacher_id);
  if (filters.day_of_week) query = query.eq("day_of_week", filters.day_of_week);
  if (filters.from_date) query = query.gte("start_time", filters.from_date);
  if (filters.to_date) query = query.lte("end_time", filters.to_date);

  const { data } = await query;
  const entries = (data ?? []) as TimetableEntryRow[];
  const lookups = await loadTimetableLookups(supabase, schoolId);

  return entries.map((entry) => mapEntry(entry, lookups));
}

export async function getTimetableEntryById(
  entryId: string,
): Promise<TimetableEntryWithRelations | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("timetable_entries")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", entryId)
    .maybeSingle();

  if (error || !data) return null;

  const entry = data as TimetableEntryRow;
  const lookups = await loadTimetableLookups(supabase, schoolId);

  return mapEntry(entry, lookups);
}

export async function getCurrentTeacherTimetableContext(): Promise<{
  teacher: TeacherRow;
  entries: TimetableEntryWithRelations[];
} | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: teacher } = await supabase
    .from("teachers")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (!teacher) return null;

  const entries = await getTeacherTimetable(teacher.id);

  return { teacher, entries: entries?.entries ?? [] };
}

export async function getTeacherTimetable(
  teacherId: string,
  academicYearId?: string,
): Promise<TeacherTimetableResult | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data: teacher } = await supabase
    .from("teachers")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", teacherId)
    .maybeSingle();

  if (!teacher) return null;

  let query = supabase
    .from("timetable_entries")
    .select("*")
    .eq("school_id", schoolId)
    .eq("teacher_id", teacherId);

  if (academicYearId) {
    query = query.eq("academic_year_id", academicYearId);
  }

  const { data } = await query
    .order("day_of_week", { ascending: true })
    .order("period_number", { ascending: true });

  const entries = (data ?? []) as TimetableEntryRow[];
  const lookups = await loadTimetableLookups(supabase, schoolId);

  return { teacher, entries: entries.map((entry) => mapEntry(entry, lookups)) };
}

export async function getStudentTimetable(
  studentId: string,
  academicYearId?: string,
): Promise<StudentTimetableResult | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", studentId)
    .maybeSingle();

  if (!student) return null;

  let enrollmentQuery = supabase
    .from("student_enrollments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId);

  if (academicYearId) {
    enrollmentQuery = enrollmentQuery.eq("academic_year_id", academicYearId);
  }

  const { data: enrollments } = await enrollmentQuery;
  const enrollment = (enrollments ?? []).find(
    (row) =>
      row.status === "enrolled" ||
      row.status === "promoted" ||
      row.status === "repeated",
  ) ?? null;

  const entries: TimetableEntryWithRelations[] = [];

  if (enrollment) {
    const entriesQuery = supabase
      .from("timetable_entries")
      .select("*")
      .eq("school_id", schoolId)
      .eq("academic_year_id", enrollment.academic_year_id)
      .eq("class_id", enrollment.class_id);

    if (enrollment.section_id) {
      entriesQuery.eq("section_id", enrollment.section_id);
    }

    const { data: entryRows } = await entriesQuery;
    const entryList = (entryRows ?? []) as TimetableEntryRow[];
    const lookups = await loadTimetableLookups(supabase, schoolId);

    entries.push(...entryList.map((entry) => mapEntry(entry, lookups)));
  }

  return { student, enrollment, entries };
}

export async function getParentTimetable(
  studentId: string,
  academicYearId?: string,
): Promise<StudentTimetableResult | null> {
  const verified = await getVerifiedLinkedStudent(studentId);

  if (!verified) return null;

  const result = await getStudentTimetable(verified.student.id, academicYearId);

  if (!result) return null;

  return {
    ...result,
    student: verified.student,
  };
}
