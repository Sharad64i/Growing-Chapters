import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseStorageProvider } from "@/lib/storage";
import { getSchoolClient } from "@/lib/school-context";
import type {
  AcademicYearRow,
  ClassRow,
  Database,
  GuardianRow,
  GuardianRelationship,
  SectionRow,
  StudentDocumentRow,
  StudentEnrollmentRow,
  StudentRow,
  StudentStatus,
} from "@/types/database";

export const PAGE_SIZE = 10;

export type StudentListFilters = {
  search?: string;
  classId?: string;
  sectionId?: string;
  status?: StudentStatus;
  page?: number;
};

export type StudentRecord = StudentRow & {
  className: string | null;
  sectionName: string | null;
};

export type StudentPage = {
  items: StudentRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type GuardianLink = GuardianRow & {
  linkId: string;
  relationship: GuardianRelationship;
  isPrimary: boolean;
  isEmergencyContact: boolean;
};

export type EnrollmentRecord = StudentEnrollmentRow & {
  academicYearName: string;
  className: string;
  sectionName: string | null;
};

export type DocumentRecord = StudentDocumentRow & {
  downloadUrl: string | null;
};

export type StudentProfile = {
  student: StudentRow;
  className: string | null;
  sectionName: string | null;
  guardians: GuardianLink[];
  enrollments: EnrollmentRecord[];
  documents: DocumentRecord[];
};

export type StudentFormOptions = {
  classes: ClassRow[];
  sections: SectionRow[];
  years: AcademicYearRow[];
  currentYear: AcademicYearRow | null;
};

type Lookups = {
  classById: Map<string, ClassRow>;
  sectionById: Map<string, SectionRow>;
  yearById: Map<string, AcademicYearRow>;
};

async function loadLookups(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<Lookups> {
  const [classes, sections, years] = await Promise.all([
    supabase.from("classes").select("*").eq("school_id", schoolId),
    supabase.from("sections").select("*").eq("school_id", schoolId),
    supabase.from("academic_years").select("*").eq("school_id", schoolId),
  ]);

  if (classes.error || sections.error || years.error) {
    console.error(
      "[students] Could not load academic lookups",
      classes.error?.code ?? sections.error?.code ?? years.error?.code,
    );
  }

  return {
    classById: new Map((classes.data ?? []).map((entry) => [entry.id, entry])),
    sectionById: new Map(
      (sections.data ?? []).map((entry) => [entry.id, entry]),
    ),
    yearById: new Map((years.data ?? []).map((entry) => [entry.id, entry])),
  };
}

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

export async function listStudents(
  filters: StudentListFilters = {},
): Promise<StudentPage> {
  const { supabase, schoolId } = await getSchoolClient();

  const page = Math.max(1, Math.floor(filters.page ?? 1));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("students")
    .select("*", { count: "exact" })
    .eq("school_id", schoolId)
    .is("deleted_at", null)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true })
    .range(from, to);

  const search = cleanSearch(filters.search);

  if (search) {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,admission_number.ilike.%${search}%`,
    );
  }

  if (filters.classId) {
    query = query.eq("class_id", filters.classId);
  }

  if (filters.sectionId) {
    query = query.eq("section_id", filters.sectionId);
  }

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("[students] Could not load students", error.code);
    return {
      items: [],
      total: 0,
      page,
      pageSize: PAGE_SIZE,
      totalPages: 0,
    };
  }

  const lookups = await loadLookups(supabase, schoolId);
  const items = (data ?? []).map((student) => ({
    ...student,
    className: student.class_id
      ? (lookups.classById.get(student.class_id)?.name ?? null)
      : null,
    sectionName: student.section_id
      ? (lookups.sectionById.get(student.section_id)?.name ?? null)
      : null,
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

export type TeacherStudentScope = {
  classSectionPairs: Array<{ classId: string; sectionId: string | null }>;
};

function matchesTeacherScope(
  student: { class_id: string | null; section_id: string | null },
  scope: TeacherStudentScope,
) {
  return scope.classSectionPairs.some((pair) => {
    if (pair.classId !== student.class_id) return false;
    if (!pair.sectionId) return true;
    return pair.sectionId === student.section_id;
  });
}

export async function listStudentsForTeacher(
  filters: StudentListFilters = {},
  scope: TeacherStudentScope,
): Promise<StudentPage> {
  const { supabase, schoolId } = await getSchoolClient();
  const page = Math.max(1, Math.floor(filters.page ?? 1));

  let query = supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .is("deleted_at", null)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true });

  const search = cleanSearch(filters.search);
  if (search) {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,admission_number.ilike.%${search}%`,
    );
  }
  if (filters.classId) query = query.eq("class_id", filters.classId);
  if (filters.sectionId) query = query.eq("section_id", filters.sectionId);
  if (filters.status) query = query.eq("status", filters.status);

  const { data, error } = await query;
  if (error) {
    console.error("[students] Could not load scoped students", error.code);
    return { items: [], total: 0, page, pageSize: PAGE_SIZE, totalPages: 0 };
  }

  const lookups = await loadLookups(supabase, schoolId);
  const scoped = (data ?? [])
    .filter((s) => matchesTeacherScope(s, scope))
    .map((student) => ({
      ...student,
      className: student.class_id ? (lookups.classById.get(student.class_id)?.name ?? null) : null,
      sectionName: student.section_id ? (lookups.sectionById.get(student.section_id)?.name ?? null) : null,
    }));

  const total = scoped.length;
  const from = (page - 1) * PAGE_SIZE;
  const items = scoped.slice(from, from + PAGE_SIZE);
  return { items, total, page, pageSize: PAGE_SIZE, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getStudentProfile(
  studentId: string,
): Promise<StudentProfile | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data: student, error } = await supabase
    .from("students")
    .select("*")
    .eq("id", studentId)
    .eq("school_id", schoolId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    console.error("[students] Could not load student", error.code);
    return null;
  }

  if (!student) {
    return null;
  }

  const [linkResult, enrollmentResult, documentResult, lookups] =
    await Promise.all([
      supabase
        .from("student_guardians")
        .select("*")
        .eq("school_id", schoolId)
        .eq("student_id", studentId)
        .order("is_primary", { ascending: false }),
      supabase
        .from("student_enrollments")
        .select("*")
        .eq("school_id", schoolId)
        .eq("student_id", studentId)
        .order("start_date", { ascending: false }),
      supabase
        .from("student_documents")
        .select("*")
        .eq("school_id", schoolId)
        .eq("student_id", studentId)
        .order("created_at", { ascending: false }),
      loadLookups(supabase, schoolId),
    ]);

  const links = linkResult.data ?? [];
  const guardianIds = [...new Set(links.map((link) => link.guardian_id))];

  const guardianResult =
    guardianIds.length > 0
      ? await supabase
          .from("guardians")
          .select("*")
          .eq("school_id", schoolId)
          .in("id", guardianIds)
      : { data: [] as GuardianRow[], error: null };

  const guardianById = new Map(
    (guardianResult.data ?? []).map((guardian) => [guardian.id, guardian]),
  );

  const guardians: GuardianLink[] = links.flatMap((link) => {
    const guardian = guardianById.get(link.guardian_id);

    if (!guardian) {
      return [];
    }

    return [
      {
        ...guardian,
        linkId: link.id,
        relationship: link.relationship,
        isPrimary: link.is_primary,
        isEmergencyContact: link.is_emergency_contact,
      },
    ];
  });

  const enrollments: EnrollmentRecord[] = (enrollmentResult.data ?? []).map(
    (enrollment) => ({
      ...enrollment,
      academicYearName:
        lookups.yearById.get(enrollment.academic_year_id)?.name ??
        "Unknown year",
      className:
        lookups.classById.get(enrollment.class_id)?.name ?? "Unknown class",
      sectionName: enrollment.section_id
        ? (lookups.sectionById.get(enrollment.section_id)?.name ?? null)
        : null,
    }),
  );

  const storage = createSupabaseStorageProvider(supabase);
  const documents: DocumentRecord[] = await Promise.all(
    (documentResult.data ?? []).map(async (document) => {
      let downloadUrl: string | null = null;

      try {
        downloadUrl = await storage.createSignedUrl(
          "student-documents",
          document.storage_path,
          600,
        );
      } catch (signedUrlError) {
        console.error(
          "[students] Could not sign document URL",
          signedUrlError instanceof Error ? signedUrlError.message : "unknown",
        );
      }

      return { ...document, downloadUrl };
    }),
  );

  return {
    student,
    className: student.class_id
      ? (lookups.classById.get(student.class_id)?.name ?? null)
      : null,
    sectionName: student.section_id
      ? (lookups.sectionById.get(student.section_id)?.name ?? null)
      : null,
    guardians,
    enrollments,
    documents,
  };
}

export async function getStudentFormOptions(): Promise<StudentFormOptions> {
  const { supabase, schoolId } = await getSchoolClient();

  const [classesResult, sectionsResult, yearsResult] = await Promise.all([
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

  const classes = classesResult.data ?? [];
  const sections = sectionsResult.data ?? [];
  const years = yearsResult.data ?? [];
  const currentYear = years.find((year) => year.is_current) ?? years[0] ?? null;

  return {
    classes,
    sections: currentYear
      ? sections.filter((section) => section.academic_year_id === currentYear.id)
      : [],
    years,
    currentYear,
  };
}

export async function getCurrentAcademicYearId(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("academic_years")
    .select("id, is_current, start_date")
    .eq("school_id", schoolId)
    .order("is_current", { ascending: false })
    .order("start_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[students] Could not resolve current year", error.code);
    return null;
  }

  return data?.id ?? null;
}
