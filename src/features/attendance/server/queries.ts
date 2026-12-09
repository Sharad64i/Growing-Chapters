import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  type AttendanceStatus,
} from "@/features/attendance/schemas/attendance";
import { getParentPortalContext, getVerifiedLinkedStudent } from "@/features/parents/server/queries";
import { getSchoolClient } from "@/lib/school-context";
import type {
  AcademicYearRow,
  AttendanceSessionRow,
  ClassRow,
  Database,
  SectionRow,
  StudentAttendanceRow,
  StudentEnrollmentRow,
  StudentRow,
  TeacherRow,
} from "@/types/database";

export type AttendanceOptions = {
  years: AcademicYearRow[];
  currentYear: AcademicYearRow | null;
  classes: ClassRow[];
  sections: SectionRow[];
};

export type TeacherAttendanceClass = {
  assignmentId: string;
  classId: string;
  sectionId: string | null;
  className: string;
  sectionName: string | null;
  academicYearId: string;
  academicYearName: string;
  subjectName: string | null;
};

export type TeacherAttendanceScope = {
  teacher: TeacherRow;
  classTeacherClasses: TeacherAttendanceClass[];
  authorisedSessionIds: string[];
};

export type AttendanceSessionCounts = Record<AttendanceStatus, number> & {
  marked: number;
  total: number;
  rate: number | null;
};

export type AttendanceSessionRecord = AttendanceSessionRow & {
  className: string;
  sectionName: string | null;
  academicYearName: string;
  counts: AttendanceSessionCounts;
};

export type AttendanceStudent = StudentRow & {
  className: string | null;
  sectionName: string | null;
};

export type AttendanceRegisterStudent = AttendanceStudent & {
  attendance: StudentAttendanceRow | null;
};

export type AttendanceRegisterData = {
  authorised: boolean;
  session: AttendanceSessionRow | null;
  className: string;
  sectionName: string | null;
  academicYearName: string;
  students: AttendanceRegisterStudent[];
  canManage: boolean;
};

export type AttendanceRecord = StudentAttendanceRow & {
  sessionLabel: string | null;
  className: string | null;
  sectionName: string | null;
  academicYearName: string | null;
  studentName: string;
  admissionNumber: string;
};

export type AttendanceMonthSummary = {
  month: string;
  label: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  notMarked: number;
  marked: number;
  total: number;
  rate: number | null;
};

export type StudentAttendanceOverview = {
  records: AttendanceRecord[];
  months: AttendanceMonthSummary[];
  counts: AttendanceSessionCounts;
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

  return {
    classById: new Map((classes.data ?? []).map((entry) => [entry.id, entry])),
    sectionById: new Map(
      (sections.data ?? []).map((entry) => [entry.id, entry]),
    ),
    yearById: new Map((years.data ?? []).map((entry) => [entry.id, entry])),
  };
}

export function emptyAttendanceCounts(): AttendanceSessionCounts {
  return {
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    not_marked: 0,
    marked: 0,
    total: 0,
    rate: null,
  };
}

export function countAttendance(
  rows: readonly Pick<StudentAttendanceRow, "status">[],
): AttendanceSessionCounts {
  const counts = emptyAttendanceCounts();

  for (const row of rows) {
    counts[row.status] += 1;
    counts.total += 1;
  }

  counts.marked =
    counts.present + counts.absent + counts.late + counts.excused;
  counts.rate =
    counts.marked > 0
      ? Math.round(((counts.present + counts.late) / counts.marked) * 100)
      : null;

  return counts;
}

function monthLabel(month: string): string {
  const [year, monthNumber] = month.split("-");
  const date = new Date(Number(year), Number(monthNumber) - 1, 1);

  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function summariseMonths(records: readonly AttendanceRecord[]): AttendanceMonthSummary[] {
  const groups = new Map<string, AttendanceRecord[]>();

  for (const record of records) {
    const month = record.attendance_date.slice(0, 7);
    const group = groups.get(month) ?? [];
    group.push(record);
    groups.set(month, group);
  }

  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, rows]) => {
      const counts = countAttendance(rows);

      return {
        month,
        label: monthLabel(month),
        present: counts.present,
        absent: counts.absent,
        late: counts.late,
        excused: counts.excused,
        notMarked: counts.not_marked,
        marked: counts.marked,
        total: counts.total,
        rate: counts.rate,
      };
    });
}

export async function getAttendanceOptions(): Promise<AttendanceOptions> {
  const { supabase, schoolId } = await getSchoolClient();

  const [yearsResult, classesResult, sectionsResult] = await Promise.all([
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
  ]);

  const years = yearsResult.data ?? [];
  const currentYear = years.find((year) => year.is_current) ?? years[0] ?? null;

  return {
    years,
    currentYear,
    classes: classesResult.data ?? [],
    sections: sectionsResult.data ?? [],
  };
}

export async function getCurrentTeacherAttendanceScope(): Promise<TeacherAttendanceScope | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: teacher } = await supabase
    .from("teachers")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (!teacher) return null;

  const [assignmentsResult, authorisedResult, lookups] = await Promise.all([
    supabase
      .from("teacher_class_assignments")
      .select("*")
      .eq("school_id", schoolId)
      .eq("teacher_id", teacher.id),
    supabase
      .from("attendance_session_teachers")
      .select("session_id")
      .eq("school_id", schoolId)
      .eq("teacher_id", teacher.id),
    loadLookups(supabase, schoolId),
  ]);

  const classTeacherClasses = (assignmentsResult.data ?? [])
    .filter((assignment) => assignment.is_class_teacher)
    .map<TeacherAttendanceClass>((assignment) => ({
      assignmentId: assignment.id,
      classId: assignment.class_id,
      sectionId: assignment.section_id,
      className:
        lookups.classById.get(assignment.class_id)?.name ?? "Class",
      sectionName: assignment.section_id
        ? (lookups.sectionById.get(assignment.section_id)?.name ?? null)
        : null,
      academicYearId: assignment.academic_year_id,
      academicYearName:
        lookups.yearById.get(assignment.academic_year_id)?.name ?? "Year",
      subjectName: null,
    }));

  return {
    teacher,
    classTeacherClasses,
    authorisedSessionIds: (authorisedResult.data ?? []).map(
      (row) => row.session_id,
    ),
  };
}

function isClassTeacherFor(
  scope: TeacherAttendanceScope | null,
  academicYearId: string,
  classId: string,
  sectionId: string | null,
): boolean {
  return Boolean(
    scope?.classTeacherClasses.some(
      (entry) =>
        entry.academicYearId === academicYearId &&
        entry.classId === classId &&
        (sectionId === null ||
          entry.sectionId === null ||
          entry.sectionId === sectionId),
    ),
  );
}

async function loadSessionLookups(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  sessionIds: string[],
): Promise<{
  sessionById: Map<string, AttendanceSessionRow>;
  studentById: Map<string, StudentRow>;
  lookups: Lookups;
}> {
  const [sessionsResult, lookups] = await Promise.all([
    sessionIds.length > 0
      ? supabase
          .from("attendance_sessions")
          .select("*")
          .eq("school_id", schoolId)
          .in("id", sessionIds)
      : Promise.resolve({ data: [] as AttendanceSessionRow[] }),
    loadLookups(supabase, schoolId),
  ]);

  const sessionById = new Map(
    (sessionsResult.data ?? []).map((entry) => [entry.id, entry]),
  );
  const studentIds = new Set<string>();

  const recordsResult =
    sessionIds.length > 0
      ? await supabase
          .from("student_attendance")
          .select("student_id")
          .eq("school_id", schoolId)
          .in("session_id", sessionIds)
      : { data: [] as Pick<StudentAttendanceRow, "student_id">[] };

  for (const row of recordsResult.data ?? []) {
    studentIds.add(row.student_id);
  }

  const studentById = new Map<string, StudentRow>();
  if (studentIds.size > 0) {
    const { data } = await supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .in("id", [...studentIds]);

    for (const student of data ?? []) studentById.set(student.id, student);
  }

  return { sessionById, studentById, lookups };
}

async function loadSessionRecords(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  sessionIds: string[],
  studentId?: string,
): Promise<AttendanceRecord[]> {
  if (sessionIds.length === 0) return [];

  let query = supabase
    .from("student_attendance")
    .select("*")
    .eq("school_id", schoolId)
    .in("session_id", sessionIds)
    .order("attendance_date", { ascending: false });

  if (studentId) query = query.eq("student_id", studentId);

  const { data } = await query;
  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { sessionById, studentById, lookups } = await loadSessionLookups(
    supabase,
    schoolId,
    sessionIds,
  );
  const studentIds = [...new Set(rows.map((row) => row.student_id))];
  const missingStudents = studentIds.filter((id) => !studentById.has(id));

  if (missingStudents.length > 0) {
    const { data: students } = await supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .in("id", missingStudents);

    for (const student of students ?? []) studentById.set(student.id, student);
  }

  return rows.map((row) => {
    const session = row.session_id
      ? sessionById.get(row.session_id)
      : undefined;
    const student = studentById.get(row.student_id);

    return {
      ...row,
      sessionLabel: session?.session_label ?? null,
      className: session
        ? (lookups.classById.get(session.class_id)?.name ?? null)
        : null,
      sectionName:
        session?.section_id
          ? (lookups.sectionById.get(session.section_id)?.name ?? null)
          : null,
      academicYearName: session
        ? (lookups.yearById.get(session.academic_year_id)?.name ?? null)
        : null,
      studentName: student
        ? `${student.first_name} ${student.last_name}`.trim()
        : "Student",
      admissionNumber: student?.admission_number ?? "",
    };
  });
}

export type AttendanceSessionFilters = {
  academicYearId?: string;
  classId?: string;
  sectionId?: string;
  date?: string;
  fromDate?: string;
  toDate?: string;
  studentId?: string;
  limit?: number;
};

export async function listTeacherAttendanceSessions(
  filters: AttendanceSessionFilters = {},
): Promise<AttendanceSessionRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();
  const limit = filters.limit ?? 60;

  let query = supabase
    .from("attendance_sessions")
    .select("*")
    .eq("school_id", schoolId)
    .order("attendance_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (filters.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }
  if (filters.classId) query = query.eq("class_id", filters.classId);
  if (filters.sectionId) query = query.eq("section_id", filters.sectionId);
  if (filters.date) query = query.eq("attendance_date", filters.date);
  if (filters.fromDate) query = query.gte("attendance_date", filters.fromDate);
  if (filters.toDate) query = query.lte("attendance_date", filters.toDate);

  const { data: sessions } = await query;
  const sessionIds = (sessions ?? []).map((session) => session.id);

  if (sessionIds.length === 0) return [];

  const [records, lookups] = await Promise.all([
    supabase
      .from("student_attendance")
      .select("*")
      .eq("school_id", schoolId)
      .in("session_id", sessionIds),
    loadLookups(supabase, schoolId),
  ]);

  const recordsBySession = new Map<string, StudentAttendanceRow[]>();
  for (const record of records.data ?? []) {
    if (!record.session_id) continue;
    const rows = recordsBySession.get(record.session_id) ?? [];
    rows.push(record);
    recordsBySession.set(record.session_id, rows);
  }

  return (sessions ?? []).map((session) => ({
    ...session,
    className: lookups.classById.get(session.class_id)?.name ?? "Class",
    sectionName: session.section_id
      ? (lookups.sectionById.get(session.section_id)?.name ?? null)
      : null,
    academicYearName:
      lookups.yearById.get(session.academic_year_id)?.name ?? "Year",
    counts: countAttendance(recordsBySession.get(session.id) ?? []),
  }));
}

export async function listTeacherAttendanceRecords(
  filters: AttendanceSessionFilters = {},
): Promise<AttendanceRecord[]> {
  const sessions = await listTeacherAttendanceSessions({
    ...filters,
    limit: filters.limit ?? 60,
  });

  if (sessions.length === 0) return [];

  const { supabase, schoolId } = await getSchoolClient();

  return loadSessionRecords(
    supabase,
    schoolId,
    sessions.map((session) => session.id),
    filters.studentId,
  );
}

export async function listTeacherAttendanceStudents(): Promise<AttendanceStudent[]> {
  const { supabase, schoolId } = await getSchoolClient();
  const scope = await getCurrentTeacherAttendanceScope();

  if (!scope || scope.classTeacherClasses.length === 0) return [];

  const classIds = [...new Set(scope.classTeacherClasses.map((entry) => entry.classId))];

  let query = supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .is("deleted_at", null)
    .in("class_id", classIds)
    .order("last_name", { ascending: true })
    .order("first_name", { ascending: true });

  const sectionIds = scope.classTeacherClasses
    .map((entry) => entry.sectionId)
    .filter((value): value is string => Boolean(value));

  if (sectionIds.length > 0 && sectionIds.length === scope.classTeacherClasses.length) {
    query = query.in("section_id", sectionIds);
  }

  const { data } = await query;
  const lookups = await loadLookups(supabase, schoolId);

  return (data ?? []).filter((student) =>
    scope.classTeacherClasses.some(
      (entry) =>
        entry.classId === student.class_id &&
        (entry.sectionId === null || entry.sectionId === student.section_id),
    ),
  ).map((student) => ({
    ...student,
    className: student.class_id
      ? (lookups.classById.get(student.class_id)?.name ?? null)
      : null,
    sectionName: student.section_id
      ? (lookups.sectionById.get(student.section_id)?.name ?? null)
      : null,
  }));
}

export async function getAttendanceRegister(params: {
  sessionId?: string;
  academicYearId: string;
  classId: string;
  sectionId?: string | null;
  attendanceDate: string;
  sessionLabel?: string;
}): Promise<AttendanceRegisterData | null> {
  const { supabase, schoolId, context } = await getSchoolClient();
  const scope = await getCurrentTeacherAttendanceScope();
  const isAdministrator = context.dashboardRoles.includes("administrator");

  let session: AttendanceSessionRow | null = null;

  if (params.sessionId) {
    const { data } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", params.sessionId)
      .maybeSingle();
    session = data ?? null;
    if (!session) return null;
  } else {
    let sessionQuery = supabase
      .from("attendance_sessions")
      .select("*")
      .eq("school_id", schoolId)
      .eq("academic_year_id", params.academicYearId)
      .eq("class_id", params.classId)
      .eq("attendance_date", params.attendanceDate)
      .eq("session_label", params.sessionLabel ?? "Daily");

    sessionQuery = params.sectionId
      ? sessionQuery.eq("section_id", params.sectionId)
      : sessionQuery.is("section_id", null);

    const { data } = await sessionQuery.maybeSingle();
    session = data ?? null;
  }

  if (session) {
    params.academicYearId = session.academic_year_id;
    params.classId = session.class_id;
    params.sectionId = session.section_id;
    params.attendanceDate = session.attendance_date;
  }

  const isClassTeacher = isClassTeacherFor(
    scope,
    params.academicYearId,
    params.classId,
    params.sectionId ?? null,
  );
  const isAuthorisedSessionTeacher = Boolean(
    session &&
      scope &&
      (isClassTeacher ||
        scope.authorisedSessionIds.includes(session.id)),
  );
  const canManage = isAdministrator || isClassTeacher || isAuthorisedSessionTeacher;

  if (!canManage) {
    return null;
  }

  const lookups = await loadLookups(supabase, schoolId);
  const yearName =
    lookups.yearById.get(params.academicYearId)?.name ?? "Academic year";
  const className = lookups.classById.get(params.classId)?.name ?? "Class";
  const sectionName = params.sectionId
    ? (lookups.sectionById.get(params.sectionId)?.name ?? null)
    : null;

  let students: StudentRow[] = [];

  const enrollmentResult = await supabase
    .from("student_enrollments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("academic_year_id", params.academicYearId)
    .eq("class_id", params.classId)
    .in("status", ["enrolled", "promoted", "repeated"]);

  const enrollments = (enrollmentResult.data ?? []).filter((entry) =>
    params.sectionId ? entry.section_id === params.sectionId : true,
  ) as StudentEnrollmentRow[];

  if (enrollments.length > 0) {
    const { data } = await supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .is("deleted_at", null)
      .in("id", enrollments.map((entry) => entry.student_id))
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true });

    students = data ?? [];
  }

  if (students.length === 0) {
    let query = supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .is("deleted_at", null)
      .eq("class_id", params.classId)
      .order("last_name", { ascending: true })
      .order("first_name", { ascending: true });

    if (params.sectionId) query = query.eq("section_id", params.sectionId);

    const { data } = await query;
    students = data ?? [];
  }

  let attendance: StudentAttendanceRow[] = [];
  if (session) {
    const { data } = await supabase
      .from("student_attendance")
      .select("*")
      .eq("school_id", schoolId)
      .eq("session_id", session.id);
    attendance = data ?? [];
  }

  const attendanceByStudent = new Map(
    attendance.map((row) => [row.student_id, row]),
  );

  return {
    authorised: true,
    session,
    className,
    sectionName,
    academicYearName: yearName,
    canManage,
    students: students.map((student) => ({
      ...student,
      className,
      sectionName,
      attendance: attendanceByStudent.get(student.id) ?? null,
    })),
  };
}

export async function getStudentAttendanceOverview(
  studentId: string,
  options: { academicYearId?: string; limit?: number } = {},
): Promise<StudentAttendanceOverview> {
  const { supabase, schoolId } = await getSchoolClient();

  let sessionIds: string[] | null = null;

  if (options.academicYearId) {
    const { data } = await supabase
      .from("attendance_sessions")
      .select("id")
      .eq("school_id", schoolId)
      .eq("academic_year_id", options.academicYearId);

    sessionIds = (data ?? []).map((row) => row.id);
    if (sessionIds.length === 0) {
      return {
        records: [],
        months: [],
        counts: emptyAttendanceCounts(),
      };
    }
  }

  let query = supabase
    .from("student_attendance")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .order("attendance_date", { ascending: false })
    .limit(options.limit ?? 180);

  if (sessionIds) query = query.in("session_id", sessionIds);

  const { data } = await query;
  const rows = data ?? [];

  if (rows.length === 0) {
    return {
      records: [],
      months: [],
      counts: emptyAttendanceCounts(),
    };
  }

  const presentSessionIds = [
    ...new Set(
      rows
        .map((row) => row.session_id)
        .filter((value): value is string => Boolean(value)),
    ),
  ];

  const [sessionsResult, lookups, studentResult] = await Promise.all([
    presentSessionIds.length > 0
      ? supabase
          .from("attendance_sessions")
          .select("*")
          .eq("school_id", schoolId)
          .in("id", presentSessionIds)
      : Promise.resolve({ data: [] as AttendanceSessionRow[] }),
    loadLookups(supabase, schoolId),
    supabase
      .from("students")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", studentId)
      .maybeSingle(),
  ]);

  const sessionById = new Map(
    (sessionsResult.data ?? []).map((entry) => [entry.id, entry]),
  );
  const student = studentResult.data;
  const studentName = student
    ? `${student.first_name} ${student.last_name}`.trim()
    : "Student";

  const records: AttendanceRecord[] = rows.map((row) => {
    const session = row.session_id
      ? sessionById.get(row.session_id)
      : undefined;

    return {
      ...row,
      sessionLabel: session?.session_label ?? null,
      className: session
        ? (lookups.classById.get(session.class_id)?.name ?? null)
        : null,
      sectionName: session?.section_id
        ? (lookups.sectionById.get(session.section_id)?.name ?? null)
        : null,
      academicYearName: session
        ? (lookups.yearById.get(session.academic_year_id)?.name ?? null)
        : null,
      studentName,
      admissionNumber: student?.admission_number ?? "",
    };
  });

  return {
    records,
    months: summariseMonths(records),
    counts: countAttendance(rows),
  };
}

export async function getParentAttendanceOverview(
  studentId: string,
  options: { academicYearId?: string } = {},
): Promise<
  | (StudentAttendanceOverview & {
      studentName: string;
      className: string | null;
      sectionName: string | null;
    })
  | null
> {
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) return null;

  const overview = await getStudentAttendanceOverview(studentId, options);

  return {
    ...overview,
    studentName: `${verified.student.first_name} ${verified.student.last_name}`.trim(),
    className: verified.student.className,
    sectionName: verified.student.sectionName,
  };
}

export type ParentAttendanceChild = {
  id: string;
  name: string;
  className: string | null;
  sectionName: string | null;
};

export async function listParentAttendanceChildren(): Promise<
  ParentAttendanceChild[]
> {
  const portal = await getParentPortalContext();
  if (!portal) return [];

  return portal.linkedStudents.map((student) => ({
    id: student.id,
    name: `${student.first_name} ${student.last_name}`.trim(),
    className: student.className,
    sectionName: student.sectionName,
  }));
}

export type AdminAttendanceOverview = {
  sessions: AttendanceSessionRecord[];
  records: AttendanceRecord[];
  counts: AttendanceSessionCounts;
  options: AttendanceOptions;
};

export async function getAdminAttendanceOverview(
  filters: AttendanceSessionFilters = {},
): Promise<AdminAttendanceOverview> {
  const [options, sessions] = await Promise.all([
    getAttendanceOptions(),
    listAdminAttendanceSessions(filters),
  ]);

  const { supabase, schoolId } = await getSchoolClient();
  const records = await loadSessionRecords(
    supabase,
    schoolId,
    sessions.map((session) => session.id),
    filters.studentId,
  );

  return {
    sessions,
    records,
    counts: countAttendance(records),
    options,
  };
}

export async function listAdminAttendanceSessions(
  filters: AttendanceSessionFilters = {},
): Promise<AttendanceSessionRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();
  const limit = filters.limit ?? 100;

  let query = supabase
    .from("attendance_sessions")
    .select("*")
    .eq("school_id", schoolId)
    .order("attendance_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (filters.academicYearId) {
    query = query.eq("academic_year_id", filters.academicYearId);
  }
  if (filters.classId) query = query.eq("class_id", filters.classId);
  if (filters.sectionId) query = query.eq("section_id", filters.sectionId);
  if (filters.date) query = query.eq("attendance_date", filters.date);
  if (filters.fromDate) query = query.gte("attendance_date", filters.fromDate);
  if (filters.toDate) query = query.lte("attendance_date", filters.toDate);

  const { data: sessions } = await query;
  const sessionIds = (sessions ?? []).map((session) => session.id);

  if (sessionIds.length === 0) return [];

  const [records, lookups] = await Promise.all([
    supabase
      .from("student_attendance")
      .select("*")
      .eq("school_id", schoolId)
      .in("session_id", sessionIds),
    loadLookups(supabase, schoolId),
  ]);

  const recordsBySession = new Map<string, StudentAttendanceRow[]>();
  for (const record of records.data ?? []) {
    if (!record.session_id) continue;
    const rows = recordsBySession.get(record.session_id) ?? [];
    rows.push(record);
    recordsBySession.set(record.session_id, rows);
  }

  return (sessions ?? []).map((session) => ({
    ...session,
    className: lookups.classById.get(session.class_id)?.name ?? "Class",
    sectionName: session.section_id
      ? (lookups.sectionById.get(session.section_id)?.name ?? null)
      : null,
    academicYearName:
      lookups.yearById.get(session.academic_year_id)?.name ?? "Year",
    counts: countAttendance(recordsBySession.get(session.id) ?? []),
  }));
}

export type SessionTeacherOption = {
  id: string;
  name: string;
};

export type AdminAttendanceSessionDetail = {
  session: AttendanceSessionRecord;
  records: AttendanceRecord[];
  history: AttendanceHistoryRecord[];
  teachers: SessionTeacherOption[];
  authorisedTeachers: SessionTeacherOption[];
};

export type AttendanceHistoryRecord = {
  id: string;
  action: "create" | "update" | "delete";
  studentName: string;
  previousStatus: AttendanceStatus | null;
  newStatus: AttendanceStatus | null;
  previousNote: string | null;
  newNote: string | null;
  changedAt: string;
};

export async function listSessionAttendanceHistory(
  sessionId: string,
): Promise<AttendanceHistoryRecord[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("student_attendance_history")
    .select("*")
    .eq("school_id", schoolId)
    .eq("session_id", sessionId)
    .order("changed_at", { ascending: false })
    .limit(100);

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const studentIds = [...new Set(rows.map((row) => row.student_id))];
  const { data: students } = await supabase
    .from("students")
    .select("id, first_name, last_name")
    .eq("school_id", schoolId)
    .in("id", studentIds);
  const studentById = new Map(
    (students ?? []).map((student) => [
      student.id,
      `${student.first_name} ${student.last_name}`.trim(),
    ]),
  );

  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    studentName: studentById.get(row.student_id) ?? "Student",
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    previousNote: row.previous_note,
    newNote: row.new_note,
    changedAt: row.changed_at,
  }));
}

export async function getAdminAttendanceSession(
  sessionId: string,
): Promise<AdminAttendanceSessionDetail | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const [{ data: session }, records, teachersResult, authorisedResult, history] =
    await Promise.all([
      supabase
        .from("attendance_sessions")
        .select("*")
        .eq("school_id", schoolId)
        .eq("id", sessionId)
        .maybeSingle(),
      loadSessionRecords(supabase, schoolId, [sessionId]),
      supabase
        .from("teachers")
        .select("id, first_name, last_name, status")
        .eq("school_id", schoolId)
        .neq("status", "inactive")
        .order("last_name", { ascending: true }),
      supabase
        .from("attendance_session_teachers")
        .select("teacher_id")
        .eq("school_id", schoolId)
        .eq("session_id", sessionId),
      listSessionAttendanceHistory(sessionId),
    ]);

  if (!session) return null;

  const lookups = await loadLookups(supabase, schoolId);
  const sessionRecord: AttendanceSessionRecord = {
    ...session,
    className: lookups.classById.get(session.class_id)?.name ?? "Class",
    sectionName: session.section_id
      ? (lookups.sectionById.get(session.section_id)?.name ?? null)
      : null,
    academicYearName:
      lookups.yearById.get(session.academic_year_id)?.name ?? "Year",
    counts: countAttendance(records),
  };

  const teacherById = new Map(
    (teachersResult.data ?? []).map((teacher) => [
      teacher.id,
      `${teacher.first_name} ${teacher.last_name}`.trim(),
    ]),
  );
  const authorisedIds = new Set(
    (authorisedResult.data ?? []).map((row) => row.teacher_id),
  );

  return {
    session: sessionRecord,
    records,
    history,
    teachers: (teachersResult.data ?? []).map((teacher) => ({
      id: teacher.id,
      name: teacherById.get(teacher.id) ?? "Teacher",
    })),
    authorisedTeachers: (teachersResult.data ?? [])
      .filter((teacher) => authorisedIds.has(teacher.id))
      .map((teacher) => ({
        id: teacher.id,
        name: teacherById.get(teacher.id) ?? "Teacher",
      })),
  };
}

export async function listStudentAttendanceStudents(): Promise<
  AttendanceStudent | null
> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!student) return null;

  const lookups = await loadLookups(supabase, schoolId);

  return {
    ...student,
    className: student.class_id
      ? (lookups.classById.get(student.class_id)?.name ?? null)
      : null,
    sectionName: student.section_id
      ? (lookups.sectionById.get(student.section_id)?.name ?? null)
      : null,
  };
}

export { ATTENDANCE_STATUSES, ATTENDANCE_STATUS_LABELS };
export type { AttendanceStatus };
