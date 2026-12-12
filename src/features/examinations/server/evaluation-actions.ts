"use server";

import { revalidatePath } from "next/cache";

import {
  answerSheetUploadSchema,
  examQuestionSchema,
  modelAnswerSchema,
  pageMappingSchema,
  questionEvaluationSchema,
} from "@/features/examinations/schemas/evaluation";
import { computeEvaluation } from "@/features/examinations/calculation";
import { computeEvaluationIssues } from "@/features/examinations/evaluation-issues";
import { getSchoolClient, type SchoolClient } from "@/lib/school-context";
import { errorState, formValues, successState, type FormState } from "@/lib/form-state";
import { buildStoragePath, describeUpload, isAllowedMimeType, MAX_UPLOAD_BYTES } from "@/lib/files";
import { createSupabaseStorageProvider } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { rolesCan } from "@/lib/auth/permissions";
import { draftAnswerFeedback, draftModelAnswer } from "@/features/examinations/server/ai-service";
import type { ExamQuestionRow, ExamScheduleRow } from "@/types/database";

const BUCKET = "learning-resources" as const;

function adminStorage() {
  return createSupabaseStorageProvider(createAdminClient());
}

function revalidateEvaluation(examId: string, scheduleId: string) {
  const paths = [
    `/dashboard/administrator/examinations/${examId}`,
    `/dashboard/teacher/examinations`,
    `/dashboard/teacher/examinations/${examId}/schedules/${scheduleId}/evaluation`,
    `/dashboard/teacher/examinations/${examId}/schedules/${scheduleId}/marks`,
    `/dashboard/student/examinations`,
    `/dashboard/parent/examinations`,
  ];
  for (const path of paths) revalidatePath(path);
}

async function canManageSchedule(client: SchoolClient, scheduleId: string) {
  if (rolesCan(client.context.dashboardRoles, "academics.manage")) return true;
  const { data } = await client.supabase.rpc("current_teacher_can_evaluate_schedule", {
    target_school_id: client.schoolId,
    target_exam_schedule_id: scheduleId,
  });
  return data === true;
}

async function getSchedule(
  client: SchoolClient,
  examId: string,
  scheduleId: string,
): Promise<ExamScheduleRow | null> {
  const { data } = await client.supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", scheduleId)
    .eq("exam_id", examId)
    .maybeSingle();
  return (data as ExamScheduleRow | null) ?? null;
}

export async function saveExamQuestionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const parsed = examQuestionSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const { exam_id, exam_schedule_id } = parsed.data;
  const schedule = await getSchedule(client, exam_id, exam_schedule_id);
  if (!schedule) return errorState("Exam paper was not found.");
  if (!(await canManageSchedule(client, exam_schedule_id))) {
    return errorState("You do not have permission to manage this paper.");
  }

  const id = String(formData.get("id") ?? "").trim();
  const payload = {
    ...parsed.data,
    school_id: client.schoolId,
    updated_by: client.context.user.id,
  };

  const query = id
    ? client.supabase.from("exam_questions").update(payload).eq("school_id", client.schoolId).eq("id", id).eq("exam_schedule_id", exam_schedule_id)
    : client.supabase.from("exam_questions").insert({ ...payload, created_by: client.context.user.id });

  const { error } = await query;
  if (error) {
    console.error("[exam-eval] Save question failed", error.code);
    return errorState(
      error.code === "23505"
        ? "A question with the same order/label already exists."
        : "Could not save the question.",
    );
  }

  revalidateEvaluation(exam_id, exam_schedule_id);
  return successState(id ? "Question updated." : "Question added.");
}

export async function deleteExamQuestionAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const questionId = String(formData.get("id") ?? "");
  if (!examId || !scheduleId || !questionId) return errorState("Missing question reference.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");

  const { error } = await client.supabase
    .from("exam_questions")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("id", questionId)
    .eq("exam_schedule_id", scheduleId);
  if (error) {
    console.error("[exam-eval] Delete question failed", error.code);
    return errorState("Could not delete the question.");
  }
  revalidateEvaluation(examId, scheduleId);
  return successState("Question deleted.");
}

export async function saveModelAnswerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const parsed = modelAnswerSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);
  const { exam_schedule_id, question_id } = parsed.data;
  if (!(await canManageSchedule(client, exam_schedule_id))) return errorState("You do not have permission.");

  const { data: question } = await client.supabase
    .from("exam_questions")
    .select("id, exam_id")
    .eq("school_id", client.schoolId)
    .eq("id", question_id)
    .eq("exam_schedule_id", exam_schedule_id)
    .maybeSingle();
  if (!question) return errorState("Question was not found.");

  const payload = {
    school_id: client.schoolId,
    exam_schedule_id,
    question_id,
    draft_answer: parsed.data.draft_answer,
    marking_points: parsed.data.marking_points,
    status: parsed.data.status,
    approved_by: parsed.data.status === "approved" ? client.context.user.id : null,
    approved_at: parsed.data.status === "approved" ? new Date().toISOString() : null,
  };

  const { error } = await client.supabase
    .from("exam_question_model_answers")
    .upsert(payload, { onConflict: "question_id" });

  if (error) {
    console.error("[exam-eval] Save model answer failed", error.code);
    return errorState("Could not save the model answer.");
  }

  revalidateEvaluation((question as { exam_id: string }).exam_id, exam_schedule_id);
  return successState(
    parsed.data.status === "approved"
      ? "Model answer approved."
      : "Model answer saved as draft.",
  );
}

export async function uploadAnswerSheetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const parsed = answerSheetUploadSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);

  const { exam_id, exam_schedule_id, student_id, kind } = parsed.data;
  const schedule = await getSchedule(client, exam_id, exam_schedule_id);
  if (!schedule) return errorState("Exam paper was not found.");
  if (!(await canManageSchedule(client, exam_schedule_id))) return errorState("You do not have permission.");

  const upload = formData.get("file");
  if (!(upload instanceof File) || !upload.size) return errorState("Choose a file to upload.");
  if (upload.size > MAX_UPLOAD_BYTES) return errorState("File is too large (max 25 MB).");
  if (!isAllowedMimeType("document", upload.type)) {
    return errorState("Unsupported file type. Upload a PDF or image.");
  }

  const pageCount = Math.max(1, Number(formData.get("page_count") ?? 1) || 1);
  const path = buildStoragePath(
    [client.schoolId, "exam-answer-sheets", exam_schedule_id, student_id, kind],
    upload.name,
  );

  try {
    await adminStorage().upload({
      bucket: BUCKET,
      path,
      file: upload,
      contentType: upload.type || "application/octet-stream",
    });
  } catch (error) {
    console.error("[exam-eval] Upload failed", error);
    return errorState("The file could not be uploaded. Try again.");
  }

  const descriptor = describeUpload(upload, path);
  const { data: sheet, error } = await client.supabase
    .from("exam_answer_sheets")
    .upsert(
      {
        school_id: client.schoolId,
        exam_id,
        exam_schedule_id,
        student_id,
        kind,
        storage_bucket: BUCKET,
        storage_path: path,
        file_name: descriptor.fileName,
        mime_type: descriptor.mimeType,
        file_size_bytes: descriptor.fileSize,
        page_count: pageCount,
        uploaded_by: client.context.user.id,
      },
      { onConflict: "school_id,exam_schedule_id,student_id,kind" },
    )
    .select("id")
    .single();

  if (error || !sheet) {
    console.error("[exam-eval] Save sheet failed", error?.code);
    return errorState("Could not save the answer sheet record.");
  }

  // Replace page rows with a simple 1..N page range for this upload.
  await client.supabase
    .from("exam_answer_sheet_pages")
    .delete()
    .eq("school_id", client.schoolId)
    .eq("answer_sheet_id", sheet.id);

  const pages = Array.from({ length: pageCount }, (_, i) => ({
    school_id: client.schoolId,
    answer_sheet_id: sheet.id,
    page_number: i + 1,
    storage_path: path,
    rotation_degrees: 0,
  }));
  await client.supabase.from("exam_answer_sheet_pages").insert(pages);

  revalidateEvaluation(exam_id, exam_schedule_id);
  return successState(`${kind === "original" ? "Original" : "Checked"} answer sheet uploaded.`);
}

export async function saveQuestionEvaluationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const parsed = questionEvaluationSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);
  const input = parsed.data;

  const examId = String(formData.get("exam_id") ?? "");
  const { data: schedule } = await client.supabase
    .from("exam_schedules")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", input.exam_schedule_id)
    .eq("exam_id", examId)
    .maybeSingle();
  if (!schedule) return errorState("Exam paper was not found.");
  if (!(await canManageSchedule(client, input.exam_schedule_id))) return errorState("You do not have permission.");

  const { data: question } = await client.supabase
    .from("exam_questions")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", input.question_id)
    .eq("exam_schedule_id", input.exam_schedule_id)
    .maybeSingle();
  const q = question as ExamQuestionRow | null;
  if (!q) return errorState("Question was not found.");
  if (input.awarded_marks != null && input.awarded_marks > q.max_marks) {
    return errorState(`Marks cannot exceed ${q.max_marks}.`);
  }
  if (input.status === "marked" && input.awarded_marks == null) {
    return errorState("Enter marks or set status to Pending/Needs manual review.");
  }
  if (!input.reason && String(formData.get("existing_marks") ?? "") !== String(input.awarded_marks ?? "")) {
    // reason optional for first entry; required when changing existing marks
    const existingMarks = formData.get("existing_marks");
    if (existingMarks !== null && String(existingMarks) !== "" && String(existingMarks) !== String(input.awarded_marks ?? "")) {
      return errorState("Please provide a reason for the marks change.");
    }
  }

  const { data: existing } = await client.supabase
    .from("exam_question_evaluations")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("question_id", input.question_id)
    .eq("student_id", input.student_id)
    .maybeSingle();

  const { data: saved, error } = await client.supabase
    .from("exam_question_evaluations")
    .upsert(
      {
        school_id: client.schoolId,
        exam_id: examId,
        exam_schedule_id: input.exam_schedule_id,
        student_id: input.student_id,
        question_id: input.question_id,
        awarded_marks: input.awarded_marks,
        status: input.status,
        teacher_comment: input.teacher_comment,
        what_was_correct: input.what_was_correct,
        what_was_wrong: input.what_was_wrong,
        how_to_improve: input.how_to_improve,
        evaluated_by: client.context.user.id,
        evaluated_at: new Date().toISOString(),
      },
      { onConflict: "school_id,question_id,student_id" },
    )
    .select("id")
    .single();

  if (error || !saved) {
    console.error("[exam-eval] Save evaluation failed", error?.code);
    return errorState(error?.code === "23514" ? "Marks cannot exceed the question maximum." : "Could not save evaluation.");
  }

  const oldMarks = (existing as { awarded_marks: number | null } | null)?.awarded_marks ?? null;
  const oldStatus = (existing as { status: string | null } | null)?.status ?? null;
  const changed = oldMarks !== input.awarded_marks || oldStatus !== input.status;
  if (changed) {
    await client.supabase.from("exam_marks_audit").insert({
      school_id: client.schoolId,
      exam_schedule_id: input.exam_schedule_id,
      student_id: input.student_id,
      question_id: input.question_id,
      evaluation_id: saved.id,
      actor_user_id: client.context.user.id,
      action: !existing ? "mark_created" : input.awarded_marks == null && oldMarks != null ? "mark_cleared" : "mark_updated",
      old_marks: oldMarks,
      new_marks: input.awarded_marks,
      old_status: oldStatus,
      new_status: input.status,
      reason: input.reason,
      metadata: {},
    });
  }

  revalidateEvaluation(examId, input.exam_schedule_id);
  return successState("Evaluation saved.");
}

export async function publishEvaluationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  if (!examId || !scheduleId) return errorState("Missing exam paper reference.");

  const schedule = await getSchedule(client, examId, scheduleId);
  if (!schedule) return errorState("Exam paper was not found.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");

  const [{ data: questions }, { data: modelAnswers }, { data: evaluations }, { data: sheets }, { data: dismissals }, { data: mappings }, { data: students }] = await Promise.all([
    client.supabase.from("exam_questions").select("id, question_number, sub_question_label, max_marks, choice_group_key, choice_group_required_count").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId),
    client.supabase.from("exam_question_model_answers").select("question_id, status").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId),
    client.supabase.from("exam_question_evaluations").select("question_id, student_id, awarded_marks, status, ai_suggested_marks, what_was_correct, what_was_wrong").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId),
    client.supabase.from("exam_answer_sheets").select("id, student_id").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId),
    client.supabase.from("exam_evaluation_flag_dismissals").select("flag_key, student_id, question_id").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId),
    client.supabase.from("exam_question_page_mappings").select("student_id, question_id, answer_sheet_page_id").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId),
    (schedule.section_id
      ? client.supabase.from("students").select("id").eq("school_id", client.schoolId).eq("class_id", schedule.class_id).eq("section_id", schedule.section_id).is("deleted_at", null)
      : client.supabase.from("students").select("id").eq("school_id", client.schoolId).eq("class_id", schedule.class_id).is("deleted_at", null)),
  ]);

  const qs = (questions ?? []) as Array<Pick<ExamQuestionRow, "id" | "max_marks" | "choice_group_key" | "choice_group_required_count"> & { question_number?: number; sub_question_label?: string | null }>;
  if (qs.length === 0) return errorState("Add questions before publishing evaluation.");

  const approved = new Set((modelAnswers ?? []).filter((a) => a.status === "approved").map((a) => a.question_id));
  const missingApproval = qs.filter((q) => !approved.has(q.id));
  if (missingApproval.length > 0) {
    return errorState(`Approve model answers for all questions before publishing (${missingApproval.length} pending).`);
  }

  const overMax = (evaluations ?? []).find((e) => {
    const q = qs.find((qq) => qq.id === e.question_id);
    return q && e.awarded_marks != null && e.awarded_marks > q.max_marks;
  });
  if (overMax) return errorState("Resolve marks above maximum before publishing.");

  // Validate choice-group configuration.
  const groups = new Map<string, { count: number; required: number }>();
  for (const q of qs) {
    if (!q.choice_group_key) continue;
    const g = groups.get(q.choice_group_key) ?? { count: 0, required: q.choice_group_required_count ?? 0 };
    g.count += 1;
    g.required = q.choice_group_required_count ?? g.required;
    groups.set(q.choice_group_key, g);
  }
  for (const [key, g] of groups) {
    if (g.required < 1 || g.required > g.count) {
      return errorState(`Choice group "${key}" is invalid (best ${g.required} of ${g.count}).`);
    }
  }

  // Basic totals sanity check (computed in code).
  const byStudent = new Map<string, typeof evaluations>();
  for (const row of evaluations ?? []) {
    const list = byStudent.get(row.student_id) ?? [];
    list.push(row);
    byStudent.set(row.student_id, list);
  }
  for (const [, rows] of byStudent) {
    const studentRows = rows ?? [];
    const computed = computeEvaluation(
      qs.map((q) => ({
        id: q.id,
        label: q.id,
        maxMarks: q.max_marks,
        choiceGroupKey: q.choice_group_key,
        choiceGroupRequiredCount: q.choice_group_required_count,
      })),
      studentRows.map((r) => ({
        questionId: (r as { question_id: string }).question_id,
        awardedMarks: (r as { awarded_marks: number | null }).awarded_marks,
        status: (r as { status: "pending" | "marked" | "not_started" | "needs_manual_review" }).status,
      })),
    );
    if (computed.summary.totalAwardedMarks > computed.summary.totalMaxMarks) {
      return errorState("Calculated totals are invalid. Review marks before publishing.");
    }
  }

  const sheetIds = ((sheets ?? []) as Array<{id:string}>).map((x) => x.id);
  const { data: pageRows } = sheetIds.length
    ? await client.supabase.from("exam_answer_sheet_pages").select("id, answer_sheet_id").eq("school_id", client.schoolId).in("answer_sheet_id", sheetIds)
    : { data: [] as Array<{ id: string; answer_sheet_id: string }> };
  const sheetById = new Map(((sheets ?? []) as Array<{id:string; student_id:string}>).map((x) => [x.id, x]));
  const issues = computeEvaluationIssues({
    questions: qs.map((q) => ({ id: q.id, label: `Q${(q as { question_number?: number }).question_number ?? ""}${(q as { sub_question_label?: string | null }).sub_question_label ?? ""}`, maxMarks: q.max_marks, choiceGroupKey: q.choice_group_key, choiceGroupRequiredCount: q.choice_group_required_count })),
    evaluations: ((evaluations ?? []) as Array<{ student_id: string; question_id: string; awarded_marks: number | null; status: "pending"|"marked"|"not_started"|"needs_manual_review"; ai_suggested_marks: number | null; what_was_correct: string | null; what_was_wrong: string | null }>).map((e) => ({ studentId: e.student_id, questionId: e.question_id, awardedMarks: e.awarded_marks, status: e.status, aiSuggestedMarks: e.ai_suggested_marks, whatWasCorrect: e.what_was_correct, whatWasWrong: e.what_was_wrong })),
    modelAnswers: ((modelAnswers ?? []) as Array<{ question_id: string; status: "draft"|"edited"|"approved" }>).map((a) => ({ questionId: a.question_id, status: a.status })),
    pages: ((pageRows ?? []) as Array<{ id: string; answer_sheet_id: string }>).map((p) => ({ id: p.id, studentId: sheetById.get(p.answer_sheet_id)?.student_id ?? "" })).filter((p) => p.studentId),
    mappings: ((mappings ?? []) as Array<{ student_id: string; question_id: string; answer_sheet_page_id: string }>).map((m) => ({ studentId: m.student_id, questionId: m.question_id, answerSheetPageId: m.answer_sheet_page_id })),
    studentIds: ((students ?? []) as Array<{id:string}>).map((st) => st.id),
  });
  const dismissed = new Set(((dismissals ?? []) as Array<{ flag_key: string; student_id: string | null; question_id: string | null }>).map((d) => `${d.flag_key}|${d.student_id ?? ""}|${d.question_id ?? ""}`));
  const unresolvedSerious = issues.filter((i) => i.severity === "serious" && !dismissed.has(`${i.key}|${i.studentId ?? ""}|${i.questionId ?? ""}`));
  if (unresolvedSerious.length > 0) {
    return errorState(`Cannot publish: ${unresolvedSerious.length} serious evaluation issue(s) remain. Resolve or dismiss them with a reason.`);
  }

  const { error } = await client.supabase
    .from("exam_schedules")
    .update({
      evaluation_published_at: new Date().toISOString(),
      evaluation_published_by: client.context.user.id,
    })
    .eq("school_id", client.schoolId)
    .eq("id", scheduleId)
    .eq("exam_id", examId);

  if (error) {
    console.error("[exam-eval] Publish failed", error.code);
    return errorState("Could not publish evaluation.");
  }

  revalidateEvaluation(examId, scheduleId);
  return successState("Evaluation published. Students can now see approved results.");
}

export async function savePageMappingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const parsed = pageMappingSchema.safeParse(formValues(formData));
  if (!parsed.success) return errorState(parsed.error);
  if (!(await canManageSchedule(client, parsed.data.exam_schedule_id))) return errorState("You do not have permission.");
  const examId = String(formData.get("exam_id") ?? "");

  const { error } = await client.supabase.from("exam_question_page_mappings").upsert(
    {
      school_id: client.schoolId,
      exam_schedule_id: parsed.data.exam_schedule_id,
      student_id: parsed.data.student_id,
      question_id: parsed.data.question_id,
      answer_sheet_page_id: parsed.data.answer_sheet_page_id,
      created_by: client.context.user.id,
    },
    { onConflict: "question_id,student_id,answer_sheet_page_id" },
  );
  if (error) {
    console.error("[exam-eval] Save mapping failed", error.code);
    return errorState("Could not map the page to the question.");
  }
  revalidateEvaluation(examId, parsed.data.exam_schedule_id);
  return successState("Page mapped to question.");
}

export async function createRecheckRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const questionId = String(formData.get("question_id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!examId || !scheduleId || !questionId) return errorState("Missing request details.");
  if (reason.length < 5) return errorState("Please give a short reason for the recheck request.");

  const { data: student } = await client.supabase
    .from("students")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("user_id", client.context.user.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!student) return errorState("Student profile was not found.");

  const { data: schedule } = await client.supabase
    .from("exam_schedules")
    .select("id, evaluation_published_at")
    .eq("school_id", client.schoolId)
    .eq("id", scheduleId)
    .eq("exam_id", examId)
    .maybeSingle();
  if (!schedule?.evaluation_published_at) return errorState("Results are not published.");

  const { data: evaluation } = await client.supabase
    .from("exam_question_evaluations")
    .select("id")
    .eq("school_id", client.schoolId)
    .eq("exam_schedule_id", scheduleId)
    .eq("question_id", questionId)
    .eq("student_id", student.id)
    .maybeSingle();

  const { error } = await client.supabase.from("exam_recheck_requests").insert({
    school_id: client.schoolId,
    exam_id: examId,
    exam_schedule_id: scheduleId,
    student_id: student.id,
    question_id: questionId,
    evaluation_id: evaluation?.id ?? null,
    reason,
    status: "open",
  });
  if (error) {
    console.error("[exam-eval] Recheck request failed", error.code);
    return errorState("Could not submit recheck request.");
  }

  revalidateEvaluation(examId, scheduleId);
  return successState("Recheck request submitted.");
}

export async function draftModelAnswerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const questionId = String(formData.get("question_id") ?? "");
  if (!examId || !scheduleId || !questionId) return errorState("Missing question reference.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");

  const { data: question } = await client.supabase
    .from("exam_questions")
    .select("*")
    .eq("school_id", client.schoolId)
    .eq("id", questionId)
    .eq("exam_schedule_id", scheduleId)
    .maybeSingle();
  const q = question as ExamQuestionRow | null;
  if (!q) return errorState("Question was not found.");

  try {
    const ai = await draftModelAnswer({
      questionPrompt: q.prompt_text,
      maxMarks: q.max_marks,
      topic: q.topic,
      markingSchemeText: null,
    });

    const { error } = await client.supabase.from("exam_question_model_answers").upsert({
      school_id: client.schoolId,
      exam_schedule_id: scheduleId,
      question_id: questionId,
      draft_answer: ai.draftAnswer,
      marking_points: ai.markingPoints,
      status: "draft",
      ai_provider: ai.provider,
      ai_model: ai.model,
      ai_confidence: ai.confidence,
      ai_drafted_at: new Date().toISOString(),
      drafted_by: client.context.user.id,
      approved_by: null,
      approved_at: null,
    }, { onConflict: "question_id" });

    if (error) {
      console.error("[exam-eval] AI model answer save failed", error.code);
      return errorState("AI draft was generated but could not be saved.");
    }

    revalidateEvaluation(examId, scheduleId);
    if (ai.needsManualReview) {
      return successState("AI draft saved, but it needs manual review before approval.");
    }
    return successState("AI model answer draft saved. Review and approve it before publishing.");
  } catch (error) {
    console.error("[exam-eval] AI model answer failed", error);
    return errorState("AI draft failed. Check AI_PROVIDER/AI_API_KEY/AI_MODEL configuration.");
  }
}

export async function draftEvaluationFeedbackAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const questionId = String(formData.get("question_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  const studentAnswerText = String(formData.get("student_answer_text") ?? "").trim();
  if (!examId || !scheduleId || !questionId || !studentId) return errorState("Missing evaluation reference.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");

  const [{ data: question }, { data: modelAnswer }, { data: existing }] = await Promise.all([
    client.supabase.from("exam_questions").select("*").eq("school_id", client.schoolId).eq("id", questionId).eq("exam_schedule_id", scheduleId).maybeSingle(),
    client.supabase.from("exam_question_model_answers").select("draft_answer, marking_points").eq("school_id", client.schoolId).eq("question_id", questionId).maybeSingle(),
    client.supabase.from("exam_question_evaluations").select("*").eq("school_id", client.schoolId).eq("exam_schedule_id", scheduleId).eq("question_id", questionId).eq("student_id", studentId).maybeSingle(),
  ]);
  const q = question as ExamQuestionRow | null;
  if (!q) return errorState("Question was not found.");

  try {
    const ai = await draftAnswerFeedback({
      questionPrompt: q.prompt_text,
      modelAnswer: (modelAnswer as { draft_answer?: string | null } | null)?.draft_answer ?? null,
      markingPoints: (modelAnswer as { marking_points?: string | null } | null)?.marking_points ?? null,
      maxMarks: q.max_marks,
      studentAnswerText: studentAnswerText || null,
    });

    const existingStatus = ((existing as { status?: "not_started" | "pending" | "marked" | "needs_manual_review" } | null)?.status ?? "pending");
    const { error } = await client.supabase.from("exam_question_evaluations").upsert({
      school_id: client.schoolId,
      exam_id: examId,
      exam_schedule_id: scheduleId,
      student_id: studentId,
      question_id: questionId,
      // Never change final awarded marks automatically.
      awarded_marks: (existing as { awarded_marks?: number | null } | null)?.awarded_marks ?? null,
      status: ai.needsManualReview ? "needs_manual_review" : existingStatus,
      ai_suggested_marks: ai.suggestedMarks,
      ai_feedback: ai.feedback,
      ai_confidence: ai.confidence,
      ai_status: "draft",
      what_was_correct: (existing as { what_was_correct?: string | null } | null)?.what_was_correct ?? (ai.whatWasCorrect || null),
      what_was_wrong: (existing as { what_was_wrong?: string | null } | null)?.what_was_wrong ?? (ai.whatWasWrong || null),
      how_to_improve: (existing as { how_to_improve?: string | null } | null)?.how_to_improve ?? (ai.howToImprove || null),
      evaluated_by: (existing as { evaluated_by?: string | null } | null)?.evaluated_by ?? null,
      evaluated_at: (existing as { evaluated_at?: string | null } | null)?.evaluated_at ?? null,
    }, { onConflict: "school_id,question_id,student_id" });

    if (error) {
      console.error("[exam-eval] AI feedback save failed", error.code);
      return errorState("AI feedback was generated but could not be saved.");
    }

    revalidateEvaluation(examId, scheduleId);
    return successState(ai.needsManualReview
      ? "AI could not read/evaluate confidently. Marked as Needs manual review."
      : "AI feedback draft saved. Review and accept/edit before finalizing marks.");
  } catch (error) {
    console.error("[exam-eval] AI feedback failed", error);
    return errorState("AI draft failed. Check AI_PROVIDER/AI_API_KEY/AI_MODEL configuration.");
  }
}

export async function acceptAiFeedbackAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const questionId = String(formData.get("question_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  const decision = String(formData.get("decision") ?? "accepted");
  if (!examId || !scheduleId || !questionId || !studentId) return errorState("Missing evaluation reference.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");
  if (!["accepted", "edited", "rejected"].includes(decision)) return errorState("Invalid decision.");

  const { error } = await client.supabase
    .from("exam_question_evaluations")
    .update({ ai_status: decision as "accepted" | "edited" | "rejected" })
    .eq("school_id", client.schoolId)
    .eq("exam_schedule_id", scheduleId)
    .eq("question_id", questionId)
    .eq("student_id", studentId);
  if (error) return errorState("Could not update AI feedback status.");
  revalidateEvaluation(examId, scheduleId);
  return successState(`AI feedback ${decision}.`);
}


export async function dismissEvaluationFlagAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const flagKey = String(formData.get("flag_key") ?? "");
  const studentId = String(formData.get("student_id") ?? "") || null;
  const questionId = String(formData.get("question_id") ?? "") || null;
  const reason = String(formData.get("reason") ?? "").trim();
  if (!examId || !scheduleId || !flagKey) return errorState("Missing flag reference.");
  if (reason.length < 3) return errorState("A dismissal reason is required.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");

  const { error } = await client.supabase.from("exam_evaluation_flag_dismissals").upsert({
    school_id: client.schoolId,
    exam_id: examId,
    exam_schedule_id: scheduleId,
    flag_key: flagKey,
    student_id: studentId,
    question_id: questionId,
    reason,
    dismissed_by: client.context.user.id,
    dismissed_at: new Date().toISOString(),
  }, { onConflict: "school_id,exam_schedule_id,flag_key,student_id,question_id" });
  if (error) {
    console.error("[exam-eval] Dismiss flag failed", error.code);
    return errorState("Could not dismiss the flag.");
  }
  revalidateEvaluation(examId, scheduleId);
  return successState("Flag dismissed.");
}

export async function resolveRecheckRequestAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const client = await getSchoolClient();
  const examId = String(formData.get("exam_id") ?? "");
  const scheduleId = String(formData.get("exam_schedule_id") ?? "");
  const requestId = String(formData.get("request_id") ?? "");
  const status = String(formData.get("status") ?? "resolved");
  const teacherReply = String(formData.get("teacher_reply") ?? "").trim();
  if (!examId || !scheduleId || !requestId) return errorState("Missing recheck request reference.");
  if (!["under_review", "resolved", "rejected"].includes(status)) return errorState("Invalid status.");
  if (teacherReply.length < 2) return errorState("A reply is required.");
  if (!(await canManageSchedule(client, scheduleId))) return errorState("You do not have permission.");

  const { error } = await client.supabase
    .from("exam_recheck_requests")
    .update({
      status: status as "under_review" | "resolved" | "rejected",
      teacher_reply: teacherReply,
      resolved_by: client.context.user.id,
      resolved_at: status === "under_review" ? null : new Date().toISOString(),
    })
    .eq("school_id", client.schoolId)
    .eq("id", requestId)
    .eq("exam_schedule_id", scheduleId);
  if (error) {
    console.error("[exam-eval] Resolve recheck failed", error.code);
    return errorState("Could not update the recheck request.");
  }
  revalidateEvaluation(examId, scheduleId);
  return successState("Recheck request updated.");
}
