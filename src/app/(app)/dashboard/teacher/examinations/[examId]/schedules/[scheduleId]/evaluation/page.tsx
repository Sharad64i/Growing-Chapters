import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { getEvaluationWorkspace, computeStudentSummary } from "@/features/examinations/server/evaluation-queries";
import { QuestionSetupForm } from "@/features/examinations/components/question-setup-form";
import { ModelAnswerForm } from "@/features/examinations/components/model-answer-form";
import { AnswerSheetUploadForm } from "@/features/examinations/components/answer-sheet-upload-form";
import { QuestionEvaluationForm } from "@/features/examinations/components/question-evaluation-form";
import { PublishEvaluationForm } from "@/features/examinations/components/publish-evaluation-form";
import { PageMappingForm } from "@/features/examinations/components/page-mapping-form";
import { EvaluationIssuesPanel } from "@/features/examinations/components/evaluation-issues-panel";
import { RecheckInbox } from "@/features/examinations/components/recheck-inbox";
import { computeEvaluationIssues } from "@/features/examinations/evaluation-issues";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Evaluation workspace" };
export const instant = false;

export default async function TeacherEvaluationWorkspacePage({
  params,
}: {
  params: Promise<{ examId: string; scheduleId: string }>;
}) {
  await requireRoleAccess("teacher");
  const { examId, scheduleId } = await params;
  const workspace = await getEvaluationWorkspace(examId, scheduleId);
  if (!workspace) notFound();

  const { exam, schedule, questions, modelAnswers, students, sheets, pages, mappings, evaluations, dismissals, recheckRequests } = workspace;
  const issues = computeEvaluationIssues({
    questions: questions.map((q) => ({ id: q.id, label: `Q${q.question_number}${q.sub_question_label ?? ""}`, maxMarks: q.max_marks, choiceGroupKey: q.choice_group_key, choiceGroupRequiredCount: q.choice_group_required_count })),
    evaluations: evaluations.map((e) => ({ studentId: e.student_id, questionId: e.question_id, awardedMarks: e.awarded_marks, status: e.status, aiSuggestedMarks: e.ai_suggested_marks, whatWasCorrect: e.what_was_correct, whatWasWrong: e.what_was_wrong })),
    modelAnswers: modelAnswers.map((m) => ({ questionId: m.question_id, status: m.status })),
    pages: pages.map((p) => { const sheet = sheets.find((s) => s.id === p.answer_sheet_id); return { id: p.id, studentId: sheet?.student_id ?? "" }; }).filter((p) => p.studentId),
    mappings: mappings.map((m) => ({ studentId: m.student_id, questionId: m.question_id, answerSheetPageId: m.answer_sheet_page_id })),
    studentIds: students.map((s) => s.id),
  });
  const studentNameById = Object.fromEntries(students.map((s) => [s.id, `${s.first_name} ${s.last_name}`]));
  const questionLabelById = Object.fromEntries(questions.map((q) => [q.id, `Q${q.question_number}${q.sub_question_label ?? ""}`]));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment"
        title="Evaluation workspace"
        description={`${exam.name} · Paper ${schedule.id.slice(0, 8)} · ${schedule.exam_date}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/teacher/examinations">
              <ArrowLeft className="size-4" aria-hidden />
              Back to examinations
            </Link>
          </Button>
        }
      />

      <SectionCard title="Question setup" description="Define questions, max marks and choice rules (best N of M).">
        <QuestionSetupForm examId={exam.id} scheduleId={schedule.id} questions={questions} />
      </SectionCard>

      <SectionCard title="Model answers" description="Draft, edit and approve model answers. Students only see approved answers after publish.">
        <div className="space-y-4">
          {questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add questions first.</p>
          ) : (
            questions.map((question) => (
              <ModelAnswerForm
                key={question.id}
                examId={exam.id}
                scheduleId={schedule.id}
                question={question}
                modelAnswer={modelAnswers.find((a) => a.question_id === question.id) ?? null}
              />
            ))
          )}
        </div>
      </SectionCard>

      <SectionCard title="Answer sheets" description="Upload original and checked scanned copies. Use page count to create mappable pages.">
        <div className="space-y-4">
          {students.map((student) => {
            const studentSheets = sheets.filter((s) => s.student_id === student.id);
            return (
              <div key={student.id} className="rounded-lg border border-border p-3">
                <p className="font-medium text-sm">{student.first_name} {student.last_name} <span className="text-muted-foreground font-mono text-xs">{student.admission_number}</span></p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {studentSheets.map((sheet) => (
                    <a key={sheet.id} className="underline" href={`/files/exam-answer-sheet/${sheet.id}`} target="_blank" rel="noreferrer">
                      {sheet.kind} ({sheet.page_count ?? 1}p)
                    </a>
                  ))}
                  {studentSheets.length === 0 ? <span className="text-muted-foreground">No sheets uploaded.</span> : null}
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <AnswerSheetUploadForm examId={exam.id} scheduleId={schedule.id} studentId={student.id} kind="original" />
                  <AnswerSheetUploadForm examId={exam.id} scheduleId={schedule.id} studentId={student.id} kind="checked" />
                </div>
              </div>
            );
          })}
          {students.length === 0 ? <p className="text-sm text-muted-foreground">No active students in this class/section.</p> : null}
        </div>
      </SectionCard>

      <SectionCard title="Page-to-question mapping" description="Map uploaded answer-sheet pages to questions so students and teachers can see where each answer was written.">
        <PageMappingForm examId={exam.id} scheduleId={schedule.id} students={students} questions={questions} sheets={sheets} pages={pages} mappings={mappings} />
      </SectionCard>

      <SectionCard title="Marking" description="Enter marks per question. Totals are calculated in code. Every change is audited.">
        <div className="space-y-6">
          {students.map((student) => {
            const summary = computeStudentSummary(workspace, student.id);
            return (
              <div key={student.id} className="rounded-lg border border-border p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-sm">{student.first_name} {student.last_name}</p>
                  <p className="text-xs text-muted-foreground">Total: {summary.summary.totalAwardedMarks} / {summary.summary.totalMaxMarks} · Attempted {summary.summary.attempted} · Pending {summary.summary.pending}</p>
                </div>
                {questions.map((question) => {
                  const evaluation = evaluations.find((e) => e.student_id === student.id && e.question_id === question.id) ?? null;
                  const result = summary.questions.find((q) => q.questionId === question.id);
                  return (
                    <QuestionEvaluationForm
                      key={question.id}
                      examId={exam.id}
                      scheduleId={schedule.id}
                      studentId={student.id}
                      question={question}
                      evaluation={evaluation}
                      counted={result?.counted ?? true}
                    />
                  );
                })}
                {questions.length === 0 ? <p className="text-sm text-muted-foreground">Add questions before marking.</p> : null}
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Check my evaluation" description="Review flagged issues before publishing. Serious issues must be fixed or dismissed with a reason.">
        <EvaluationIssuesPanel examId={exam.id} scheduleId={schedule.id} issues={issues} dismissals={dismissals} />
      </SectionCard>

      <SectionCard title="Recheck requests" description="Students can request rechecks after results are published. Reply and resolve here.">
        <RecheckInbox examId={exam.id} scheduleId={schedule.id} requests={recheckRequests} studentNameById={studentNameById} questionLabelById={questionLabelById} />
      </SectionCard>

      <SectionCard title="Publish evaluation" description="Publishing is blocked until model answers are approved, totals/choice rules are valid, and serious issues are resolved or dismissed with reason.">
        <PublishEvaluationForm examId={exam.id} scheduleId={schedule.id} publishedAt={schedule.evaluation_published_at} />
      </SectionCard>
    </div>
  );
}
