import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import type { StudentRow } from "@/types/database";

export type CurrentStudentContext = {
  student: StudentRow;
  className: string | null;
  sectionName: string | null;
  academicYearName: string | null;
};

export async function getCurrentStudentContext(): Promise<CurrentStudentContext | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!student) return null;

  const [{ data: cls }, { data: section }, { data: years }] = await Promise.all([
    student.class_id ? supabase.from("classes").select("name").eq("school_id", schoolId).eq("id", student.class_id).maybeSingle() : Promise.resolve({ data: null }),
    student.section_id ? supabase.from("sections").select("name").eq("school_id", schoolId).eq("id", student.section_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("academic_years").select("name,is_current").eq("school_id", schoolId).order("start_date", { ascending: false }),
  ]);

  const currentYear = (years ?? []).find((y) => y.is_current) ?? (years ?? [])[0] ?? null;

  return {
    student,
    className: cls?.name ?? null,
    sectionName: section?.name ?? null,
    academicYearName: currentYear?.name ?? null,
  };
}
