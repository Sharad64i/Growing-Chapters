export type EvaluationIssueSeverity = "serious" | "warning";

export type EvaluationIssue = {
  key: string;
  severity: EvaluationIssueSeverity;
  title: string;
  description: string;
  studentId?: string;
  questionId?: string;
};

type Question = {
  id: string;
  label: string;
  maxMarks: number;
  choiceGroupKey: string | null;
  choiceGroupRequiredCount: number | null;
};

type Evaluation = {
  studentId: string;
  questionId: string;
  awardedMarks: number | null;
  status: "not_started" | "pending" | "marked" | "needs_manual_review";
  aiSuggestedMarks: number | null;
  whatWasCorrect?: string | null;
  whatWasWrong?: string | null;
};

type ModelAnswer = { questionId: string; status: "draft" | "edited" | "approved" };
type Page = { id: string; studentId: string };
type Mapping = { studentId: string; questionId: string; answerSheetPageId: string };

function norm(value?: string | null) {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function computeEvaluationIssues(input: {
  questions: Question[];
  evaluations: Evaluation[];
  modelAnswers: ModelAnswer[];
  pages: Page[];
  mappings: Mapping[];
  studentIds: string[];
}): EvaluationIssue[] {
  const issues: EvaluationIssue[] = [];
  const modelByQuestion = new Map(input.modelAnswers.map((m) => [m.questionId, m]));
  const evalByKey = new Map(input.evaluations.map((e) => [`${e.studentId}:${e.questionId}`, e]));

  for (const q of input.questions) {
    const model = modelByQuestion.get(q.id);
    if (!model || model.status !== "approved") {
      issues.push({
        key: `unapproved_model:${q.id}`,
        severity: "serious",
        title: `Model answer not approved for ${q.label}`,
        description: "Approve the model answer before publishing.",
        questionId: q.id,
      });
    }

    if (q.choiceGroupKey && (!q.choiceGroupRequiredCount || q.choiceGroupRequiredCount < 1)) {
      issues.push({
        key: `bad_choice_group:${q.id}`,
        severity: "serious",
        title: `Invalid choice rule for ${q.label}`,
        description: "Choice groups must define how many questions count.",
        questionId: q.id,
      });
    }
  }

  // choice group required count > group size
  const groups = new Map<string, Question[]>();
  for (const q of input.questions) {
    if (!q.choiceGroupKey) continue;
    const arr = groups.get(q.choiceGroupKey) ?? [];
    arr.push(q);
    groups.set(q.choiceGroupKey, arr);
  }
  for (const [groupKey, group] of groups) {
    const required = group[0]?.choiceGroupRequiredCount ?? 0;
    if (required > group.length) {
      issues.push({
        key: `choice_group_size:${groupKey}`,
        severity: "serious",
        title: `Choice rule impossible for group ${groupKey}`,
        description: `Rule requires best ${required} but only ${group.length} questions exist.`,
        questionId: group[0]?.id,
      });
    }
  }

  for (const studentId of input.studentIds) {
    const studentPages = input.pages.filter((p) => p.studentId === studentId);
    const mappedPageIds = new Set(input.mappings.filter((m) => m.studentId === studentId).map((m) => m.answerSheetPageId));
    const unmapped = studentPages.filter((p) => !mappedPageIds.has(p.id));
    if (unmapped.length > 0) {
      issues.push({
        key: `unchecked_pages:${studentId}`,
        severity: "warning",
        title: "Unchecked/unmapped answer pages",
        description: `${unmapped.length} uploaded page(s) are not mapped to any question.`,
        studentId,
      });
    }

    for (const q of input.questions) {
      const e = evalByKey.get(`${studentId}:${q.id}`);
      if (!e || e.status === "pending" || e.status === "not_started" || e.awardedMarks == null) {
        issues.push({
          key: `attempted_no_marks:${studentId}:${q.id}`,
          severity: "serious",
          title: `Marks missing for ${q.label}`,
          description: "This question has no final marks/status yet.",
          studentId,
          questionId: q.id,
        });
      }
      if (e && e.awardedMarks != null && e.awardedMarks > q.maxMarks) {
        issues.push({
          key: `marks_above_max:${studentId}:${q.id}`,
          severity: "serious",
          title: `Marks above max for ${q.label}`,
          description: `Awarded ${e.awardedMarks} exceeds max ${q.maxMarks}.`,
          studentId,
          questionId: q.id,
        });
      }
      if (e?.status === "needs_manual_review") {
        issues.push({
          key: `needs_manual_review:${studentId}:${q.id}`,
          severity: "serious",
          title: `Manual review needed for ${q.label}`,
          description: "AI or teacher marked this answer as needing manual review.",
          studentId,
          questionId: q.id,
        });
      }
      if (e && e.awardedMarks != null && e.aiSuggestedMarks != null) {
        const gap = Math.abs(e.awardedMarks - e.aiSuggestedMarks);
        const threshold = Math.max(1, q.maxMarks * 0.3);
        if (gap >= threshold) {
          issues.push({
            key: `ai_gap:${studentId}:${q.id}`,
            severity: "warning",
            title: `Large teacher/AI gap for ${q.label}`,
            description: `Teacher awarded ${e.awardedMarks}, AI suggested ${e.aiSuggestedMarks}. Add a reason or dismiss.`,
            studentId,
            questionId: q.id,
          });
        }
      }
    }
  }

  // Similar answers given very different marks (heuristic).
  for (const q of input.questions) {
    const byStudent = input.evaluations.filter((e) => e.questionId === q.id && e.awardedMarks != null);
    for (let i = 0; i < byStudent.length; i++) {
      for (let j = i + 1; j < byStudent.length; j++) {
        const a = byStudent[i]!;
        const b = byStudent[j]!;
        const aText = norm(a.whatWasCorrect) || norm(a.whatWasWrong);
        const bText = norm(b.whatWasCorrect) || norm(b.whatWasWrong);
        if (!aText || aText.length < 20 || aText !== bText) continue;
        const gap = Math.abs((a.awardedMarks ?? 0) - (b.awardedMarks ?? 0));
        if (gap >= Math.max(1, q.maxMarks * 0.4)) {
          issues.push({
            key: `similar_different_marks:${q.id}:${a.studentId}:${b.studentId}`,
            severity: "warning",
            title: `Similar feedback but different marks for ${q.label}`,
            description: "Two students have very similar feedback text but markedly different marks. Review for consistency.",
            questionId: q.id,
          });
        }
      }
    }
  }

  // dedupe by key
  const seen = new Set<string>();
  return issues.filter((i) => (seen.has(i.key) ? false : (seen.add(i.key), true)));
}
