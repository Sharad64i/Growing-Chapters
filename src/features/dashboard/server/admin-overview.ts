import "server-only";

import { getSchoolClient } from "@/lib/school-context";

export type AdminOverview = {
  students: number;
  teachers: number;
  parents: number;
  classes: number;
  sections: number;
  academicYear: string | null;
  term: string | null;
  pendingTasks: string[];
  recentAnnouncements: { id: string; title: string; body: string; published_at: string }[];
};

export async function getAdminOverview(): Promise<AdminOverview> {
  const { supabase, schoolId } = await getSchoolClient();

  const [students, teachers, guardians, classes, sections, years, announcements, unlinkedGuardians] = await Promise.all([
    supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", schoolId).is("deleted_at", null),
    supabase.from("teachers").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
    supabase.from("guardians").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
    supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
    supabase.from("sections").select("id", { count: "exact", head: true }).eq("school_id", schoolId),
    supabase.from("academic_years").select("name,is_current").eq("school_id", schoolId).order("start_date", { ascending: false }),
    supabase.from("school_announcements").select("id,title,body,published_at").eq("school_id", schoolId).order("published_at", { ascending: false }).limit(5),
    supabase.from("guardians").select("id", { count: "exact", head: true }).eq("school_id", schoolId).is("user_id", null),
  ]);

  const yearRows = years.data ?? [];
  const currentYear = yearRows.find((y) => y.is_current) ?? yearRows[0] ?? null;

  const pendingTasks: string[] = [];
  const unlinked = unlinkedGuardians.count ?? 0;
  if (unlinked > 0) pendingTasks.push(`${unlinked} guardian${unlinked === 1 ? "" : "s"} without a portal account invitation.`);
  const missingYear = !currentYear;
  if (missingYear) pendingTasks.push("No current academic year is set.");

  return {
    students: students.count ?? 0,
    teachers: teachers.count ?? 0,
    parents: guardians.count ?? 0,
    classes: classes.count ?? 0,
    sections: sections.count ?? 0,
    academicYear: currentYear?.name ?? null,
    term: null,
    pendingTasks,
    recentAnnouncements: (announcements.data ?? []) as AdminOverview["recentAnnouncements"],
  };
}
