import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import type { CampusRow, SchoolRow } from "@/types/database";

export async function getSchoolProfile(): Promise<SchoolRow | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("schools")
    .select("*")
    .eq("id", schoolId)
    .maybeSingle();

  if (error) {
    console.error("[school] Could not load profile", error.code);
    return null;
  }

  return data;
}

export async function listCampuses(): Promise<CampusRow[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("campuses")
    .select("*")
    .eq("school_id", schoolId)
    .order("name", { ascending: true });

  if (error) {
    console.error("[school] Could not load campuses", error.code);
    return [];
  }

  return data ?? [];
}
