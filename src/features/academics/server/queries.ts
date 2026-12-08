import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import type {
  AcademicYearRow,
  ClassRow,
  SectionRow,
  SubjectRow,
} from "@/types/database";

export async function listAcademicYears(): Promise<AcademicYearRow[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("academic_years")
    .select("*")
    .eq("school_id", schoolId)
    .order("start_date", { ascending: false });

  if (error) {
    console.error("[academics] Could not load academic years", error.code);
    return [];
  }

  return data ?? [];
}

export async function getCurrentAcademicYear(): Promise<AcademicYearRow | null> {
  const years = await listAcademicYears();

  return years.find((year) => year.is_current) ?? years[0] ?? null;
}

export async function listClasses(): Promise<ClassRow[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("classes")
    .select("*")
    .eq("school_id", schoolId)
    .order("level", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("[academics] Could not load classes", error.code);
    return [];
  }

  return data ?? [];
}

export async function listSubjects(): Promise<SubjectRow[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("subjects")
    .select("*")
    .eq("school_id", schoolId)
    .order("name", { ascending: true });

  if (error) {
    console.error("[academics] Could not load subjects", error.code);
    return [];
  }

  return data ?? [];
}

export type SectionRecord = SectionRow & {
  className: string;
  classLevel: number;
  academicYearName: string;
};

export async function listSections(filters?: {
  classId?: string;
  academicYearId?: string;
}): Promise<SectionRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();

  let query = supabase
    .from("sections")
    .select("*")
    .eq("school_id", schoolId)
    .order("name", { ascending: true });

  if (filters?.classId) {
    query = query.eq("class_id", filters.classId);
  }

  if (filters?.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[academics] Could not load sections", error.code);
    return [];
  }

  const [classes, years] = await Promise.all([listClasses(), listAcademicYears()]);

  const classById = new Map(classes.map((entry) => [entry.id, entry]));
  const yearById = new Map(years.map((entry) => [entry.id, entry]));

  return (data ?? []).map((section) => ({
    ...section,
    className: classById.get(section.class_id)?.name ?? "Unknown class",
    classLevel: classById.get(section.class_id)?.level ?? 0,
    academicYearName:
      yearById.get(section.academic_year_id)?.name ?? "Unknown year",
  }));
}
