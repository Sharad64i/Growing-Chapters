import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireRoleAccess } from "@/lib/auth/guards";
import { getPublishedResultForCurrentStudent } from "@/features/examinations/server/evaluation-queries";
import { computeEvaluation } from "@/features/examinations/calculation";
import { formatExamDate } from "@/features/examinations/format";
import { AnswerScriptViewer } from "@/features/examinations/components/answer-script-viewer";
import { RecheckRequestForm } from "@/features/examinations/components/recheck-request-form";

export const metadata: Metadata = { title: "Result details" };
export const instant = false;

export default async function StudentExamResultDetailPage({ params }: { params: Promise<{ scheduleId: string }> }) {
  await requireRoleAccess("student");
  const { scheduleId } = await params;
  const result = await getPublishedResultForCurrentStudent(scheduleId);
  if (!result) notFound();

  const { exam, schedule, subjectName, student, questions, evaluations, modelAnswers, sheets, pages, mappings, recheckRequests } = result;
  const computed = computeEvaluation(
    questions.map((q) => ({ id: q.id, label: `Q${q.question_number}${q.sub_question_label ?? ""}`, sectionLabel: q.section_label, maxMarks: q.max_marks, choiceGroupKey: q.choice_group_key, choiceGroupRequiredCount: q.choice_group_required_count })),
    evaluations.map((e) => ({ questionId: e.question_id, awardedMarks: e.awarded_marks, status: e.status })),
  );
  const pass = computed.summary.totalMaxMarks > 0 ? computed.summary.totalAwardedMarks / computed.summary.totalMaxMarks >= 0.33 : null;

  const questionRows = questions.map((q) => {
    const evaluation = evaluations.find((e) => e.question_id === q.id) ?? null;
    const model = modelAnswers.find((m) => m.question_id === q.id) ?? null;
    const calc = computed.questions.find((c) => c.questionId === q.id);
    const req = recheckRequests.find((r) => r.question_id === q.id) ?? null;
    const mappedPages = mappings
      .filter((m) => m.question_id === q.id)
      .map((m) => {
        const page = pages.find((p) => p.id === m.answer_sheet_page_id);
        const sheet = sheets.find((s) => s.id === page?.answer_sheet_id);
        return page && sheet ? { pageNumber: page.page_number, kind: sheet.kind, sheetId: sheet.id } : null;
      })
      .filter((p): p is { pageNumber: number; kind: "original" | "checked"; sheetId: string } => Boolean(p))
      .sort((a, b) => a.kind.localeCompare(b.kind) || a.pageNumber - b.pageNumber);
    return { q, evaluation, model, calc, req, mappedPages };
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title={exam.name}
        description={`${subjectName ?? "Subject"} · ${formatExamDate(schedule.exam_date)}`}
        actions={<Button variant="outline" asChild><Link href="/dashboard/student/examinations/results"><ArrowLeft className="size-4" aria-hidden />Back to results</Link></Button>}
      />

      <SectionCard title="Result summary" description="Totals are calculated from the final teacher-approved evaluation.">
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <div><p className="text-xs text-muted-foreground">Student</p><p className="font-medium">{student.first_name} {student.last_name}</p></div>
          <div><p className="text-xs text-muted-foreground">Roll / Admission no.</p><p className="font-medium font-mono">{student.admission_number}</p></div>
          <div><p className="text-xs text-muted-foreground">Marks</p><p className="font-medium">{computed.summary.totalAwardedMarks} / {computed.summary.totalMaxMarks}</p></div>
          <div><p className="text-xs text-muted-foreground">Result</p><Badge variant={pass === null ? "outline" : pass ? "secondary" : "destructive"}>{pass === null ? "Pending" : pass ? "Pass" : "Fail"}</Badge></div>
          <div><p className="text-xs text-muted-foreground">Questions</p><p className="font-medium">{computed.summary.totalQuestions}</p></div>
          <div><p className="text-xs text-muted-foreground">Attempted / Correct</p><p className="font-medium">{computed.summary.attempted} / {computed.summary.correct}</p></div>
          <div><p className="text-xs text-muted-foreground">Incorrect</p><p className="font-medium">{computed.summary.incorrect}</p></div>
          <div><p className="text-xs text-muted-foreground">Unanswered</p><p className="font-medium">{computed.summary.unanswered}</p></div>
          <div><p className="text-xs text-muted-foreground">Pending</p><p className="font-medium">{computed.summary.pending}</p></div>
          <div><p className="text-xs text-muted-foreground">Needs manual review</p><p className="font-medium">{computed.summary.needsManualReview}</p></div>
        </div>
      </SectionCard>

      <SectionCard title="Answer script" description="Toggle original and checked copy. Use zoom and rotate to inspect pages.">
        <AnswerScriptViewer sheets={sheets.map((s) => ({ id: s.id, kind: s.kind, file_name: s.file_name, mime_type: s.mime_type, page_count: s.page_count }))} pages={pages.map((p) => ({ id: p.id, answer_sheet_id: p.answer_sheet_id, page_number: p.page_number, rotation_degrees: p.rotation_degrees }))} />
      </SectionCard>

      <SectionCard title="Questions" description="Counted/ignored labels show choice-rule decisions (best N of M).">
        <div className="space-y-4">
          {questionRows.map(({ q, evaluation, model, calc, req, mappedPages }) => (
            <div key={q.id} className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">Q{q.question_number}{q.sub_question_label ?? ""} {q.section_label ? <span className="text-muted-foreground">· {q.section_label}</span> : null}</p>
                  <p className="text-sm text-muted-foreground">{q.prompt_text}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{evaluation?.status ?? "pending"}</Badge>
                  {q.choice_group_key ? <Badge variant={calc?.counted ? "secondary" : "outline"}>{calc?.counted ? `Counted (best ${q.choice_group_required_count} of ${q.choice_group_key})` : `Ignored (best ${q.choice_group_required_count} of ${q.choice_group_key})`}</Badge> : null}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4 text-sm">
                <div><p className="text-xs text-muted-foreground">Marks awarded</p><p className="font-medium">{evaluation?.awarded_marks ?? "—"} / {q.max_marks}</p></div>
                <div><p className="text-xs text-muted-foreground">Topic to revise</p><p>{q.topic ?? "—"}</p></div>
                <div className="md:col-span-2"><p className="text-xs text-muted-foreground">Your answer pages</p>
                  {mappedPages.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mt-1">
                      {mappedPages.map((p, i) => (
                        <a key={`${p.sheetId}-${p.pageNumber}-${i}`} href={`/files/exam-answer-sheet/${p.sheetId}#page=${p.pageNumber}`} target="_blank" rel="noreferrer" className="rounded border border-border px-2 py-0.5 text-xs underline">
                          {p.kind} p.{p.pageNumber}
                        </a>
                      ))}
                    </div>
                  ) : <p>No page mapping available.</p>}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-md bg-muted/20 p-3 text-sm"><p className="text-xs font-medium text-muted-foreground mb-1">What was correct</p><p>{evaluation?.what_was_correct ?? "Not provided yet."}</p></div>
                <div className="rounded-md bg-muted/20 p-3 text-sm"><p className="text-xs font-medium text-muted-foreground mb-1">What was wrong / missing</p><p>{evaluation?.what_was_wrong ?? "Not provided yet."}</p></div>
                <div className="rounded-md bg-muted/20 p-3 text-sm"><p className="text-xs font-medium text-muted-foreground mb-1">How to improve</p><p>{evaluation?.how_to_improve ?? "Not provided yet."}</p></div>
                <div className="rounded-md bg-muted/20 p-3 text-sm"><p className="text-xs font-medium text-muted-foreground mb-1">Teacher-approved model answer</p><p className="whitespace-pre-wrap">{model?.draft_answer ?? "Model answer not published."}</p>{model?.marking_points ? <p className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap">Marking points: {model.marking_points}</p> : null}</div>
              </div>

              {evaluation?.teacher_comment ? <p className="text-sm"><span className="font-medium">Teacher comment:</span> {evaluation.teacher_comment}</p> : null}
              <RecheckRequestForm examId={exam.id} scheduleId={schedule.id} questionId={q.id} existing={req} />
            </div>
          ))}
          {questionRows.length === 0 ? <p className="text-sm text-muted-foreground">No question-level evaluation has been published for this paper yet.</p> : null}
        </div>
      </SectionCard>
    </div>
  );
}
