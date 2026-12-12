export type ChoiceRule = {
  groupKey: string;
  requiredCount: number;
};

export type EvaluationQuestion = {
  id: string;
  label: string;
  sectionLabel?: string | null;
  maxMarks: number;
  choiceGroupKey?: string | null;
  choiceGroupRequiredCount?: number | null;
};

export type QuestionEvaluationInput = {
  questionId: string;
  awardedMarks: number | null;
  status: "not_started" | "pending" | "marked" | "needs_manual_review";
};

export type QuestionEvaluationResult = {
  questionId: string;
  label: string;
  sectionLabel: string | null;
  maxMarks: number;
  awardedMarks: number | null;
  status: QuestionEvaluationInput["status"];
  attempted: boolean;
  correct: boolean;
  incorrect: boolean;
  unanswered: boolean;
  pending: boolean;
  needsManualReview: boolean;
  choiceGroupKey: string | null;
  choiceGroupRequiredCount: number | null;
  counted: boolean;
  ignoredByChoiceRule: boolean;
  marksCounted: number;
};

export type EvaluationSummary = {
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  pending: number;
  needsManualReview: number;
  totalMaxMarks: number;
  totalAwardedMarks: number;
  percentage: number | null;
};

export type EvaluationComputation = {
  questions: QuestionEvaluationResult[];
  summary: EvaluationSummary;
};

function roundMarks(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isAttempted(input: QuestionEvaluationInput | undefined): boolean {
  if (!input) return false;
  if (input.status === "marked" || input.status === "needs_manual_review") {
    return input.awardedMarks !== null || input.status === "needs_manual_review";
  }
  return false;
}

function isPending(input: QuestionEvaluationInput | undefined): boolean {
  if (!input) return true;
  return input.status === "pending" || input.status === "not_started";
}

function normalizeMark(value: number | null): number | null {
  if (value == null || Number.isNaN(value)) return null;
  return roundMarks(value);
}

export function computeEvaluation(
  questions: EvaluationQuestion[],
  evaluations: QuestionEvaluationInput[],
): EvaluationComputation {
  const byQuestionId = new Map(
    evaluations.map((evaluation) => [evaluation.questionId, evaluation]),
  );

  const base = questions.map((question) => {
    const input = byQuestionId.get(question.id);
    const awardedMarks = normalizeMark(input?.awardedMarks ?? null);
    const status = input?.status ?? "pending";
    const attempted = isAttempted(input);
    const pending = isPending(input);
    const needsManualReview = status === "needs_manual_review";
    const correct = status === "marked" && awardedMarks !== null && awardedMarks >= question.maxMarks;
    const incorrect =
      status === "marked" && awardedMarks !== null && awardedMarks > 0 && awardedMarks < question.maxMarks;
    const incorrectZero = status === "marked" && awardedMarks === 0;
    const unanswered = pending || (status === "marked" && awardedMarks === null);

    return {
      questionId: question.id,
      label: question.label,
      sectionLabel: question.sectionLabel ?? null,
      maxMarks: question.maxMarks,
      awardedMarks,
      status,
      attempted,
      correct,
      incorrect: incorrect || incorrectZero,
      unanswered,
      pending,
      needsManualReview,
      choiceGroupKey: question.choiceGroupKey ?? null,
      choiceGroupRequiredCount: question.choiceGroupRequiredCount ?? null,
      counted: true,
      ignoredByChoiceRule: false,
      marksCounted: 0,
    } satisfies QuestionEvaluationResult;
  });

  const grouped = new Map<string, QuestionEvaluationResult[]>();
  for (const question of base) {
    if (!question.choiceGroupKey) continue;
    const group = grouped.get(question.choiceGroupKey) ?? [];
    group.push(question);
    grouped.set(question.choiceGroupKey, group);
  }

  for (const [, group] of grouped) {
    const requiredCount = group[0]?.choiceGroupRequiredCount ?? group.length;
    if (requiredCount >= group.length) continue;

    const ranked = [...group].sort((a, b) => {
      const aMarks = a.awardedMarks ?? -1;
      const bMarks = b.awardedMarks ?? -1;
      if (bMarks !== aMarks) return bMarks - aMarks;
      // Prefer attempted/marked answers over pending when marks tie.
      const aAttempted = a.attempted ? 1 : 0;
      const bAttempted = b.attempted ? 1 : 0;
      if (bAttempted !== aAttempted) return bAttempted - aAttempted;
      // Stable fallback: keep original order by label.
      return a.label.localeCompare(b.label);
    });

    const countedIds = new Set(ranked.slice(0, requiredCount).map((q) => q.questionId));
    for (const question of group) {
      const counted = countedIds.has(question.questionId);
      question.counted = counted;
      question.ignoredByChoiceRule = !counted;
      if (!counted) {
        question.marksCounted = 0;
      }
    }
  }

  for (const question of base) {
    if (question.counted) {
      question.marksCounted = question.awardedMarks ?? 0;
    }
  }

  const summary: EvaluationSummary = {
    totalQuestions: base.length,
    attempted: base.filter((q) => q.attempted).length,
    correct: base.filter((q) => q.correct).length,
    incorrect: base.filter((q) => q.incorrect).length,
    unanswered: base.filter((q) => q.unanswered).length,
    pending: base.filter((q) => q.pending).length,
    needsManualReview: base.filter((q) => q.needsManualReview).length,
    totalMaxMarks: roundMarks(
      base.filter((q) => q.counted).reduce((sum, q) => sum + q.maxMarks, 0),
    ),
    totalAwardedMarks: roundMarks(
      base.filter((q) => q.counted).reduce((sum, q) => sum + q.marksCounted, 0),
    ),
    percentage: null,
  };

  summary.percentage =
    summary.totalMaxMarks > 0
      ? roundMarks((summary.totalAwardedMarks / summary.totalMaxMarks) * 100)
      : null;

  return { questions: base, summary };
}
