import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getSchoolClient } from "@/lib/school-context";
import { getVerifiedLinkedStudent } from "@/features/parents/server/queries";
import {
  gradeForPercentage,
  percentageOf,
  resultStatus,
  type ExamResultStatus,
} from "@/features/examinations/grades";
import type {
  AcademicYearRow,
  ClassRow,
  Database,
  ExamMarkRow,
  ExamRow,
  ExamScheduleRow,
  ExamType,
  SectionRow,
  StudentEnrollmentRow,
  StudentResultRow,
  StudentRow,
  SubjectRow,
  TeacherRow,
} from "@/types/database";

export type { ExamMarkRow, ExamRow, ExamScheduleRow };

export type ExamOptionSet = {
  years: AcademicYearRow[];
  currentYear: AcademicYearRow | null;
  classes: ClassRow[];
  sections: SectionRow[];
  subjects: SubjectRow[];
};

export type ExamFilters = {
  academic_year_id?: string;
  exam_type?: ExamType;
  state?: "published" | "draft";
};

export type ExamWithRelations = ExamRow & {
  academicYearName: string;
  scheduleCount: number;
};

export type ExamScheduleWithRelations = ExamScheduleRow & {
  examName: string;
  examType: ExamType;
  examStartsOn: string;
  examEndsOn: string;
  examPublishedAt: string | null;
  className: string;
  sectionName: string | null;
  subjectName: string;
  subjectCode: string;
  academicYearName: string;
};

export type ExamDetail = {
  exam: ExamWithRelations;
  schedules: ExamScheduleWithRelations[];
};

export type StudentExamScheduleResult = {
  student: StudentRow;
  enrollment: StudentEnrollmentRow | null;
  schedules: ExamScheduleWithRelations[];
};

export type TeacherExamScheduleResult = {
  teacher: TeacherRow;
  schedules: ExamScheduleWithRelations[];
};

export type ExamMarkEntry = {
  student: StudentRow;
  mark: ExamMarkRow | null;
};

export type ExamMarksheet = {
  exam: ExamWithRelations;
  schedule: ExamScheduleWithRelations;
  entries: ExamMarkEntry[];
  enteredCount: number;
  absentCount: number;
  studentCount: number;
};

export type ExamMarkCount = {
  entered: number;
  absent: number;
};

export type ExamResultPaper = {
  scheduleId: string;
  subjectName: string;
  subjectCode: string;
  examDate: string;
  maxMarks: number;
  passingMarks: number | null;
  marks: number | null;
  isAbsent: boolean;
  remarks: string | null;
  percentage: number | null;
  grade: string | null;
  status: ExamResultStatus;
};

export type ExamResultSummary = {
  exam: ExamWithRelations;
  papers: ExamResultPaper[];
  obtained: number;
  maximum: number;
  percentage: number | null;
  grade: string | null;
  status: ExamResultStatus;
  absentCount: number;
};

type ExamLookups = {
  years: Map<string, AcademicYearRow>;
  classes: Map<string, ClassRow>;
  sections: Map<string, SectionRow>;
  subjects: Map<string, SubjectRow>;
  exams: Map<string, ExamRow>;
};

async function loadExamLookups(
  supabase: SupabaseClient<Database>,
  schoolId: string,
): Promise<ExamLookups> {
  const [years, classes, sections, subjects, exams] = await Promise.all([
    supabase.from("academic_years").select("*").eq("school_id", schoolId),
    supabase.from("classes").select("*").eq("school_id", schoolId),
    supabase.from("sections").select("*").eq("school_id", schoolId),
    supabase.from("subjects").select("*").eq("school_id", schoolId),
    supabase.from("exams").select("*").eq("school_id", schoolId),
  ]);

  return {
    years: new Map((years.data ?? []).map((row) => [row.id, row])),
    classes: new Map((classes.data ?? []).map((row) => [row.id, row])),
    sections: new Map((sections.data ?? []).map((row) => [row.id, row])),
    subjects: new Map((subjects.data ?? []).map((row) => [row.id, row])),
    exams: new Map((exams.data ?? []).map((row) => [row.id, row])),
  };
}

function mapSchedule(
  schedule: ExamScheduleRow,
  lookups: ExamLookups,
): ExamScheduleWithRelations {
  const exam = lookups.exams.get(schedule.exam_id);
  const section = schedule.section_id
    ? lookups.sections.get(schedule.section_id)
    : null;
  const subject = lookups.subjects.get(schedule.subject_id);
  const year = lookups.years.get(schedule.academic_year_id);

  return {
    ...schedule,
    examName: exam?.name ?? "Exam",
    examType: exam?.exam_type ?? "other",
    examStartsOn: exam?.starts_on ?? schedule.exam_date,
    examEndsOn: exam?.ends_on ?? schedule.exam_date,
    examPublishedAt: exam?.published_at ?? null,
    className: lookups.classes.get(schedule.class_id)?.name ?? "Class",
    sectionName: section?.name ?? null,
    subjectName: subject?.name ?? "Subject",
    subjectCode: subject?.code ?? "—",
    academicYearName: year?.name ?? "Academic year",
  };
}

function sortSchedules(
  schedules: ExamScheduleWithRelations[],
): ExamScheduleWithRelations[] {
  return [...schedules].sort((a, b) => {
    if (a.exam_date !== b.exam_date) return a.exam_date < b.exam_date ? -1 : 1;
    if (a.start_time !== b.start_time) return a.start_time < b.start_time ? -1 : 1;
    if (a.examName !== b.examName) return a.examName < b.examName ? -1 : 1;
    return a.subjectName < b.subjectName ? -1 : 1;
  });
}

export async function getExamOptions(): Promise<ExamOptionSet> {
  const { supabase, schoolId } = await getSchoolClient();

  const [yearsResult, classesResult, sectionsResult, subjectsResult] =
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
    ]);

  const years = yearsResult.data ?? [];
  const currentYear = years.find((year) => year.is_current) ?? years[0] ?? null;

  return {
    years,
    currentYear,
    classes: classesResult.data ?? [],
    sections: sectionsResult.data ?? [],
    subjects: subjectsResult.data ?? [],
  };
}

export async function listExams(
  filters: ExamFilters = {},
): Promise<ExamWithRelations[]> {
  const { supabase, schoolId } = await getSchoolClient();

  let query = supabase
    .from("exams")
    .select("*")
    .eq("school_id", schoolId)
    .order("starts_on", { ascending: false })
    .order("name", { ascending: true });

  if (filters.academic_year_id) {
    query = query.eq("academic_year_id", filters.academic_year_id);
  }
  if (filters.exam_type) {
    query = query.eq("exam_type", filters.exam_type);
  }
  if (filters.state === "published") {
    query = query.not("published_at", "is", null);
  }
  if (filters.state === "draft") {
    query = query.is("published_at", null);
  }

  const { data } = await query;
  const exams = (data ?? []) as ExamRow[];

  const [{ data: scheduleRows }, { data: years }] = await Promise.all([
    supabase.from("exam_schedules").select("exam_id").eq("school_id", schoolId),
    supabase.from("academic_years").select("*").eq("school_id", schoolId),
  ]);

  const countByExam = new Map<string, number>();
  for (const row of scheduleRows ?? []) {
    countByExam.set(row.exam_id, (countByExam.get(row.exam_id) ?? 0) + 1);
  }

  const yearNameById = new Map((years ?? []).map((year) => [year.id, year.name]));

  return exams.map((exam) => ({
    ...exam,
    academicYearName: yearNameById.get(exam.academic_year_id) ?? "Academic year",
    scheduleCount: countByExam.get(exam.id) ?? 0,
  }));
}

export async function getExamById(examId: string): Promise<ExamWithRelations | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data, error } = await supabase
    .from("exams")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", examId)
    .maybeSingle();

  if (error || !data) return null;

  const exam = data as ExamRow;

  const [{ count }, { data: year }] = await Promise.all([
    supabase
      .from("exam_schedules")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .eq("exam_id", examId),
    supabase
      .from("academic_years")
      .select("name")
      .eq("school_id", schoolId)
      .eq("id", exam.academic_year_id)
      .maybeSingle(),
  ]);

  return {
    ...exam,
    academicYearName: year?.name ?? "Academic year",
    scheduleCount: count ?? 0,
  };
}

export async function listExamSchedules(
  examId: string,
): Promise<ExamScheduleWithRelations[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .eq("exam_id", examId)
    .order("exam_date", { ascending: true })
    .order("start_time", { ascending: true });

  const schedules = (data ?? []) as ExamScheduleRow[];
  const lookups = await loadExamLookups(supabase, schoolId);

  return sortSchedules(schedules.map((schedule) => mapSchedule(schedule, lookups)));
}

export async function getExamDetail(examId: string): Promise<ExamDetail | null> {
  const exam = await getExamById(examId);

  if (!exam) return null;

  const schedules = await listExamSchedules(examId);

  return { exam, schedules };
}

async function findActiveEnrollment(
  supabase: SupabaseClient<Database>,
  schoolId: string,
  studentId: string,
  academicYearId?: string,
): Promise<StudentEnrollmentRow | null> {
  let query = supabase
    .from("student_enrollments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId);

  if (academicYearId) {
    query = query.eq("academic_year_id", academicYearId);
  }

  const { data } = await query;

  return (
    (data ?? []).find(
      (row) =>
        row.status === "enrolled" ||
        row.status === "promoted" ||
        row.status === "repeated",
    ) ?? null
  );
}

export async function getStudentExamSchedules(
  studentId: string,
  academicYearId?: string,
): Promise<StudentExamScheduleResult | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", studentId)
    .maybeSingle();

  if (!student) return null;

  const enrollment = await findActiveEnrollment(
    supabase,
    schoolId,
    studentId,
    academicYearId,
  );

  if (!enrollment) {
    return { student, enrollment: null, schedules: [] };
  }

  let query = supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .eq("academic_year_id", enrollment.academic_year_id)
    .eq("class_id", enrollment.class_id)
    .order("exam_date", { ascending: true })
    .order("start_time", { ascending: true });

  if (enrollment.section_id) {
    query = query.or(
      `section_id.is.null,section_id.eq.${enrollment.section_id}`,
    );
  }

  const { data } = await query;
  const schedules = (data ?? []) as ExamScheduleRow[];
  const lookups = await loadExamLookups(supabase, schoolId);

  return {
    student,
    enrollment,
    schedules: sortSchedules(schedules.map((schedule) => mapSchedule(schedule, lookups))),
  };
}

export async function getParentExamSchedules(
  studentId: string,
  academicYearId?: string,
): Promise<StudentExamScheduleResult | null> {
  const verified = await getVerifiedLinkedStudent(studentId);

  if (!verified) return null;

  const result = await getStudentExamSchedules(verified.student.id, academicYearId);

  if (!result) return null;

  return { ...result, student: verified.student };
}

export async function getTeacherExamSchedules(): Promise<TeacherExamScheduleResult | null> {
  const { supabase, schoolId, context } = await getSchoolClient();

  const { data: teacher } = await supabase
    .from("teachers")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (!teacher) return null;

  const { data: assignments } = await supabase
    .from("teacher_class_assignments")
    .select("*")
    .eq("school_id", schoolId)
    .eq("teacher_id", teacher.id);

  const assignmentList = assignments ?? [];

  if (assignmentList.length === 0) {
    return { teacher, schedules: [] };
  }

  const classIds = [...new Set(assignmentList.map((row) => row.class_id))];

  const { data } = await supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .in("class_id", classIds)
    .order("exam_date", { ascending: true })
    .order("start_time", { ascending: true });

  const schedules = ((data ?? []) as ExamScheduleRow[]).filter((schedule) =>
    assignmentList.some(
      (assignment) =>
        assignment.class_id === schedule.class_id &&
        assignment.academic_year_id === schedule.academic_year_id &&
        (assignment.section_id === null ||
          schedule.section_id === null ||
          assignment.section_id === schedule.section_id),
    ),
  );

  const lookups = await loadExamLookups(supabase, schoolId);

  return {
    teacher,
    schedules: sortSchedules(schedules.map((schedule) => mapSchedule(schedule, lookups))),
  };
}

export async function listStudentExamResults(
  studentId: string,
): Promise<StudentResultRow[]> {
  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("student_results")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(50);

  return data ?? [];
}

export async function getExamMarksheet(
  examId: string,
  scheduleId: string,
): Promise<ExamMarksheet | null> {
  const { supabase, schoolId } = await getSchoolClient();
  const detail = await getExamDetail(examId);

  if (!detail) return null;

  const schedule = detail.schedules.find((row) => row.id === scheduleId);

  if (!schedule) return null;

  let studentsQuery = supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("class_id", schedule.class_id)
    .is("deleted_at", null)
    .order("first_name", { ascending: true })
    .order("last_name", { ascending: true });

  if (schedule.section_id) {
    studentsQuery = studentsQuery.eq("section_id", schedule.section_id);
  }

  const [studentsResult, marksResult] = await Promise.all([
    studentsQuery,
    supabase
      .from("exam_marks")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId),
  ]);

  const marksByStudent = new Map(
    ((marksResult.data ?? []) as ExamMarkRow[]).map((mark) => [
      mark.student_id,
      mark,
    ]),
  );

  const entries: ExamMarkEntry[] = ((studentsResult.data ?? []) as StudentRow[]).map(
    (student) => ({
      student,
      mark: marksByStudent.get(student.id) ?? null,
    }),
  );

  const enteredCount = entries.filter((entry) => entry.mark !== null).length;
  const absentCount = entries.filter((entry) => entry.mark?.is_absent).length;

  return {
    exam: detail.exam,
    schedule,
    entries,
    enteredCount,
    absentCount,
    studentCount: entries.length,
  };
}

export async function getExamMarkCounts(
  scheduleIds: string[],
): Promise<Map<string, ExamMarkCount>> {
  const counts = new Map<string, ExamMarkCount>();

  if (scheduleIds.length === 0) return counts;

  const { supabase, schoolId } = await getSchoolClient();

  const { data } = await supabase
    .from("exam_marks")
    .select("exam_schedule_id, is_absent")
    .eq("school_id", schoolId)
    .in("exam_schedule_id", scheduleIds);

  for (const row of data ?? []) {
    const current = counts.get(row.exam_schedule_id) ?? {
      entered: 0,
      absent: 0,
    };
    current.entered += 1;
    if (row.is_absent) current.absent += 1;
    counts.set(row.exam_schedule_id, current);
  }

  return counts;
}

export async function getStudentExamResults(
  studentId: string,
): Promise<ExamResultSummary[]> {
  const { supabase, schoolId } = await getSchoolClient();
  const enrollment = await findActiveEnrollment(supabase, schoolId, studentId);

  if (!enrollment) return [];

  const { data: examRows } = await supabase
    .from("exams")
    .select("*")
    .eq("school_id", schoolId)
    .eq("academic_year_id", enrollment.academic_year_id)
    .not("published_at", "is", null)
    .order("starts_on", { ascending: false });

  const exams = (examRows ?? []) as ExamRow[];

  if (exams.length === 0) return [];

  let scheduleQuery = supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .eq("academic_year_id", enrollment.academic_year_id)
    .eq("class_id", enrollment.class_id)
    .in(
      "exam_id",
      exams.map((exam) => exam.id),
    );

  if (enrollment.section_id) {
    scheduleQuery = scheduleQuery.or(
      `section_id.is.null,section_id.eq.${enrollment.section_id}`,
    );
  }

  const { data: scheduleRows } = await scheduleQuery;
  const schedules = (scheduleRows ?? []) as ExamScheduleRow[];

  if (schedules.length === 0) return [];

  const { data: markRows } = await supabase
    .from("exam_marks")
    .select("*")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .in(
      "exam_schedule_id",
      schedules.map((schedule) => schedule.id),
    );

  const marksBySchedule = new Map(
    ((markRows ?? []) as ExamMarkRow[]).map((mark) => [
      mark.exam_schedule_id,
      mark,
    ]),
  );

  const lookups = await loadExamLookups(supabase, schoolId);
  const summaries: ExamResultSummary[] = [];

  for (const exam of exams) {
    const examSchedules = schedules.filter(
      (schedule) => schedule.exam_id === exam.id,
    );

    const papers: ExamResultPaper[] = examSchedules.map((schedule) => {
      const mark = marksBySchedule.get(schedule.id) ?? null;
      const subject = lookups.subjects.get(schedule.subject_id);
      const percentage = percentageOf(
        mark?.marks_obtained ?? null,
        schedule.max_marks,
      );

      return {
        scheduleId: schedule.id,
        subjectName: subject?.name ?? "Subject",
        subjectCode: subject?.code ?? "—",
        examDate: schedule.exam_date,
        maxMarks: schedule.max_marks,
        passingMarks: schedule.passing_marks,
        marks: mark?.marks_obtained ?? null,
        isAbsent: mark?.is_absent ?? false,
        remarks: mark?.remarks ?? null,
        percentage,
        grade: gradeForPercentage(percentage),
        status: resultStatus({
          isAbsent: mark?.is_absent ?? false,
          marks: mark?.marks_obtained ?? null,
          passingMarks: schedule.passing_marks,
        }),
      };
    });

    if (!papers.some((paper) => paper.status !== "pending")) continue;

    const obtained = papers.reduce(
      (total, paper) => total + (paper.marks ?? 0),
      0,
    );
    const maximum = papers.reduce(
      (total, paper) => total + paper.maxMarks,
      0,
    );
    const percentage = percentageOf(obtained, maximum);
    const absentCount = papers.filter((paper) => paper.isAbsent).length;
    const status: ExamResultStatus =
      absentCount === papers.length
        ? "absent"
        : papers.some(
              (paper) =>
                paper.status === "fail" || paper.status === "absent",
            )
          ? "fail"
          : papers.some((paper) => paper.status === "pending")
            ? "pending"
            : "pass";

    summaries.push({
      exam: {
        ...exam,
        academicYearName:
          lookups.years.get(exam.academic_year_id)?.name ?? "Academic year",
        scheduleCount: examSchedules.length,
      },
      papers,
      obtained,
      maximum,
      percentage,
      grade: gradeForPercentage(percentage),
      status,
      absentCount,
    });
  }

  return summaries;
}

export async function getParentExamResults(
  studentId: string,
): Promise<ExamResultSummary[]> {
  const verified = await getVerifiedLinkedStudent(studentId);

  if (!verified) return [];

  return getStudentExamResults(verified.student.id);
}
