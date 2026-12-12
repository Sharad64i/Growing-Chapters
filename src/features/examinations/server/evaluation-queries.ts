import "server-only";

import { getSchoolClient } from "@/lib/school-context";
import { computeEvaluation } from "@/features/examinations/calculation";
import type {
  ExamAnswerSheetPageRow,
  ExamAnswerSheetRow,
  ExamEvaluationFlagDismissalRow,
  ExamQuestionEvaluationRow,
  ExamQuestionModelAnswerRow,
  ExamQuestionPageMappingRow,
  ExamQuestionRow,
  ExamRecheckRequestRow,
  ExamScheduleRow,
  ExamRow,
  StudentRow,
} from "@/types/database";

export type EvaluationWorkspace = {
  exam: ExamRow;
  schedule: ExamScheduleRow;
  questions: ExamQuestionRow[];
  modelAnswers: ExamQuestionModelAnswerRow[];
  students: StudentRow[];
  sheets: ExamAnswerSheetRow[];
  pages: ExamAnswerSheetPageRow[];
  mappings: ExamQuestionPageMappingRow[];
  evaluations: ExamQuestionEvaluationRow[];
  dismissals: ExamEvaluationFlagDismissalRow[];
  recheckRequests: ExamRecheckRequestRow[];
};

export async function getEvaluationWorkspace(
  examId: string,
  scheduleId: string,
): Promise<EvaluationWorkspace | null> {
  const { supabase, schoolId } = await getSchoolClient();

  const [{ data: exam }, { data: schedule }] = await Promise.all([
    supabase.from("exams").select("*").eq("school_id", schoolId).eq("id", examId).maybeSingle(),
    supabase
      .from("exam_schedules")
      .select("*")
      .eq("school_id", schoolId)
      .eq("id", scheduleId)
      .eq("exam_id", examId)
      .maybeSingle(),
  ]);

  if (!exam || !schedule) return null;

  let studentsQuery = supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("class_id", schedule.class_id)
    .is("deleted_at", null)
    .order("first_name")
    .order("last_name");

  if (schedule.section_id) {
    studentsQuery = studentsQuery.eq("section_id", schedule.section_id);
  }

  const [students, questions, modelAnswers, sheets, evaluations, dismissals, recheckRequests] = await Promise.all([
    studentsQuery,
    supabase
      .from("exam_questions")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId)
      .order("display_order"),
    supabase
      .from("exam_question_model_answers")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId),
    supabase
      .from("exam_answer_sheets")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId),
    supabase
      .from("exam_question_evaluations")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId),
    supabase
      .from("exam_evaluation_flag_dismissals")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId),
    supabase
      .from("exam_recheck_requests")
      .select("*")
      .eq("school_id", schoolId)
      .eq("exam_schedule_id", scheduleId)
      .order("created_at", { ascending: false }),
  ]);

  const sheetIds = (sheets.data ?? []).map((sheet) => sheet.id);
  const [pages, mappings] = sheetIds.length
    ? await Promise.all([
        supabase
          .from("exam_answer_sheet_pages")
          .select("*")
          .eq("school_id", schoolId)
          .in("answer_sheet_id", sheetIds)
          .order("page_number"),
        supabase
          .from("exam_question_page_mappings")
          .select("*")
          .eq("school_id", schoolId)
          .eq("exam_schedule_id", scheduleId),
      ])
    : [{ data: [] as ExamAnswerSheetPageRow[] }, { data: [] as ExamQuestionPageMappingRow[] }];

  return {
    exam: exam as ExamRow,
    schedule: schedule as ExamScheduleRow,
    questions: (questions.data ?? []) as ExamQuestionRow[],
    modelAnswers: (modelAnswers.data ?? []) as ExamQuestionModelAnswerRow[],
    students: (students.data ?? []) as StudentRow[],
    sheets: (sheets.data ?? []) as ExamAnswerSheetRow[],
    pages: (pages.data ?? []) as ExamAnswerSheetPageRow[],
    mappings: (mappings.data ?? []) as ExamQuestionPageMappingRow[],
    evaluations: (evaluations.data ?? []) as ExamQuestionEvaluationRow[],
    dismissals: (dismissals.data ?? []) as ExamEvaluationFlagDismissalRow[],
    recheckRequests: (recheckRequests.data ?? []) as ExamRecheckRequestRow[],
  };
}

export function computeStudentSummary(
  workspace: EvaluationWorkspace,
  studentId: string,
) {
  const evaluations = workspace.evaluations.filter((row) => row.student_id === studentId);
  return computeEvaluation(
    workspace.questions.map((q) => ({
      id: q.id,
      label: q.sub_question_label ? `Q${q.question_number}${q.sub_question_label}` : `Q${q.question_number}`,
      sectionLabel: q.section_label,
      maxMarks: q.max_marks,
      choiceGroupKey: q.choice_group_key,
      choiceGroupRequiredCount: q.choice_group_required_count,
    })),
    evaluations.map((row) => ({
      questionId: row.question_id,
      awardedMarks: row.awarded_marks,
      status: row.status,
    })),
  );
}

export async function getAnswerSheetDownload(sheetId: string): Promise<{ storagePath: string } | null> {
  const { supabase, schoolId } = await getSchoolClient();
  const { data } = await supabase
    .from("exam_answer_sheets")
    .select("storage_path")
    .eq("school_id", schoolId)
    .eq("id", sheetId)
    .maybeSingle();
  if (!data?.storage_path) return null;
  return { storagePath: data.storage_path };
}

export type StudentPublishedResult = {
  exam: ExamRow;
  schedule: ExamScheduleRow;
  subjectName: string | null;
  student: StudentRow;
  summary: ReturnType<typeof computeStudentSummary>["summary"];
  questions: ExamQuestionRow[];
  evaluations: ExamQuestionEvaluationRow[];
  modelAnswers: ExamQuestionModelAnswerRow[];
  sheets: ExamAnswerSheetRow[];
  pages: ExamAnswerSheetPageRow[];
  mappings: ExamQuestionPageMappingRow[];
  recheckRequests: { question_id: string; status: string; reason: string; teacher_reply: string | null }[];
};

export async function listPublishedResultsForCurrentStudent() {
  const { supabase, schoolId, context } = await getSchoolClient();
  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!student) return { student: null as StudentRow | null, results: [] as Array<{ exam: ExamRow; schedule: ExamScheduleRow; subjectName: string | null; summary: ReturnType<typeof computeStudentSummary>["summary"] }> };

  const { data: schedules } = await supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .not("evaluation_published_at", "is", null)
    .order("exam_date", { ascending: false });
  const published = (schedules ?? []) as ExamScheduleRow[];
  if (published.length === 0) return { student: student as StudentRow, results: [] };

  const examIds = [...new Set(published.map((s) => s.exam_id))];
  const scheduleIds = published.map((s) => s.id);
  const [exams, subjects, questions, evaluations] = await Promise.all([
    supabase.from("exams").select("*").eq("school_id", schoolId).in("id", examIds),
    supabase.from("subjects").select("id,name").eq("school_id", schoolId),
    supabase.from("exam_questions").select("*").eq("school_id", schoolId).in("exam_schedule_id", scheduleIds),
    supabase.from("exam_question_evaluations").select("*").eq("school_id", schoolId).eq("student_id", student.id).in("exam_schedule_id", scheduleIds),
  ]);

  const examById = new Map(((exams.data ?? []) as ExamRow[]).map((e) => [e.id, e]));
  const subjectById = new Map(((subjects.data ?? []) as { id: string; name: string }[]).map((s) => [s.id, s.name]));

  const results = published.flatMap((schedule) => {
    const exam = examById.get(schedule.exam_id);
    if (!exam) return [];
    const qs = ((questions.data ?? []) as ExamQuestionRow[]).filter((q) => q.exam_schedule_id === schedule.id);
    const evs = ((evaluations.data ?? []) as ExamQuestionEvaluationRow[]).filter((e) => e.exam_schedule_id === schedule.id);
    const summary = computeEvaluation(
      qs.map((q) => ({ id: q.id, label: `Q${q.question_number}${q.sub_question_label ?? ""}`, sectionLabel: q.section_label, maxMarks: q.max_marks, choiceGroupKey: q.choice_group_key, choiceGroupRequiredCount: q.choice_group_required_count })),
      evs.map((e) => ({ questionId: e.question_id, awardedMarks: e.awarded_marks, status: e.status })),
    ).summary;
    return [{ exam, schedule, subjectName: subjectById.get(schedule.subject_id) ?? null, summary }];
  });

  return { student: student as StudentRow, results };
}

export async function getPublishedResultForCurrentStudent(scheduleId: string): Promise<StudentPublishedResult | null> {
  const { supabase, schoolId, context } = await getSchoolClient();
  const { data: student } = await supabase
    .from("students")
    .select("*")
    .eq("school_id", schoolId)
    .eq("user_id", context.user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!student) return null;

  const { data: schedule } = await supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", schoolId)
    .eq("id", scheduleId)
    .not("evaluation_published_at", "is", null)
    .maybeSingle();
  if (!schedule) return null;
  const sched = schedule as ExamScheduleRow;

  const [{ data: exam }, { data: subject }, { data: questions }, { data: evaluations }, { data: modelAnswers }, { data: sheets }, { data: recheckRequests }] = await Promise.all([
    supabase.from("exams").select("*").eq("school_id", schoolId).eq("id", sched.exam_id).maybeSingle(),
    supabase.from("subjects").select("id,name").eq("school_id", schoolId).eq("id", sched.subject_id).maybeSingle(),
    supabase.from("exam_questions").select("*").eq("school_id", schoolId).eq("exam_schedule_id", scheduleId).order("display_order"),
    supabase.from("exam_question_evaluations").select("*").eq("school_id", schoolId).eq("exam_schedule_id", scheduleId).eq("student_id", student.id),
    supabase.from("exam_question_model_answers").select("*").eq("school_id", schoolId).eq("exam_schedule_id", scheduleId).eq("status", "approved"),
    supabase.from("exam_answer_sheets").select("*").eq("school_id", schoolId).eq("exam_schedule_id", scheduleId).eq("student_id", student.id),
    supabase.from("exam_recheck_requests").select("question_id,status,reason,teacher_reply").eq("school_id", schoolId).eq("exam_schedule_id", scheduleId).eq("student_id", student.id),
  ]);
  if (!exam) return null;

  const sheetIds = ((sheets ?? []) as ExamAnswerSheetRow[]).map((s) => s.id);
  const [pages, mappings] = sheetIds.length
    ? await Promise.all([
        supabase.from("exam_answer_sheet_pages").select("*").eq("school_id", schoolId).in("answer_sheet_id", sheetIds).order("page_number"),
        supabase.from("exam_question_page_mappings").select("*").eq("school_id", schoolId).eq("exam_schedule_id", scheduleId).eq("student_id", student.id),
      ])
    : [{ data: [] }, { data: [] }];

  const qs = (questions ?? []) as ExamQuestionRow[];
  const evs = (evaluations ?? []) as ExamQuestionEvaluationRow[];
  const summary = computeEvaluation(
    qs.map((q) => ({ id: q.id, label: `Q${q.question_number}${q.sub_question_label ?? ""}`, sectionLabel: q.section_label, maxMarks: q.max_marks, choiceGroupKey: q.choice_group_key, choiceGroupRequiredCount: q.choice_group_required_count })),
    evs.map((e) => ({ questionId: e.question_id, awardedMarks: e.awarded_marks, status: e.status })),
  ).summary;

  return {
    exam: exam as ExamRow,
    schedule: sched,
    subjectName: ((subject as { name?: string } | null)?.name ?? null),
    student: student as StudentRow,
    summary,
    questions: qs,
    evaluations: evs,
    modelAnswers: (modelAnswers ?? []) as ExamQuestionModelAnswerRow[],
    sheets: (sheets ?? []) as ExamAnswerSheetRow[],
    pages: (pages.data ?? []) as ExamAnswerSheetPageRow[],
    mappings: (mappings.data ?? []) as ExamQuestionPageMappingRow[],
    recheckRequests: (recheckRequests ?? []) as { question_id: string; status: string; reason: string; teacher_reply: string | null }[],
  };
}
