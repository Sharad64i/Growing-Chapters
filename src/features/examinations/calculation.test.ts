import { describe, expect, it } from "vitest";

import {
  computeEvaluation,
  type EvaluationQuestion,
  type QuestionEvaluationInput,
} from "@/features/examinations/calculation";

const sampleQuestions: EvaluationQuestion[] = [
  {
    id: "q1",
    label: "Q1",
    sectionLabel: "Section A",
    maxMarks: 5,
    choiceGroupKey: "A-choice",
    choiceGroupRequiredCount: 3,
  },
  {
    id: "q2",
    label: "Q2",
    sectionLabel: "Section A",
    maxMarks: 5,
    choiceGroupKey: "A-choice",
    choiceGroupRequiredCount: 3,
  },
  {
    id: "q3",
    label: "Q3",
    sectionLabel: "Section A",
    maxMarks: 5,
    choiceGroupKey: "A-choice",
    choiceGroupRequiredCount: 3,
  },
  {
    id: "q4",
    label: "Q4",
    sectionLabel: "Section A",
    maxMarks: 5,
    choiceGroupKey: "A-choice",
    choiceGroupRequiredCount: 3,
  },
  {
    id: "q5",
    label: "Q5",
    sectionLabel: "Section B",
    maxMarks: 10,
  },
];

describe("computeEvaluation", () => {
  it("counts the best 3 of 4 attempts and ignores the lowest", () => {
    const evaluations: QuestionEvaluationInput[] = [
      { questionId: "q1", awardedMarks: 5, status: "marked" },
      { questionId: "q2", awardedMarks: 2, status: "marked" },
      { questionId: "q3", awardedMarks: 4, status: "marked" },
      { questionId: "q4", awardedMarks: 3, status: "marked" },
      { questionId: "q5", awardedMarks: 8, status: "marked" },
    ];

    const result = computeEvaluation(sampleQuestions, evaluations);
    const q2 = result.questions.find((q) => q.questionId === "q2");

    expect(q2?.counted).toBe(false);
    expect(q2?.ignoredByChoiceRule).toBe(true);
    expect(q2?.marksCounted).toBe(0);
    expect(result.questions.filter((q) => q.counted)).toHaveLength(4);
    expect(result.summary.totalMaxMarks).toBe(25); // 3*5 + 10
    expect(result.summary.totalAwardedMarks).toBe(20); // 5+4+3 + 8
  });

  it("supports best 2 of 3 and best 1 of 2 rules", () => {
    const questions: EvaluationQuestion[] = [
      { id: "a1", label: "A1", maxMarks: 4, choiceGroupKey: "A", choiceGroupRequiredCount: 2 },
      { id: "a2", label: "A2", maxMarks: 4, choiceGroupKey: "A", choiceGroupRequiredCount: 2 },
      { id: "a3", label: "A3", maxMarks: 4, choiceGroupKey: "A", choiceGroupRequiredCount: 2 },
      { id: "b1", label: "B1", maxMarks: 6, choiceGroupKey: "B", choiceGroupRequiredCount: 1 },
      { id: "b2", label: "B2", maxMarks: 6, choiceGroupKey: "B", choiceGroupRequiredCount: 1 },
    ];

    const result = computeEvaluation(questions, [
      { questionId: "a1", awardedMarks: 1, status: "marked" },
      { questionId: "a2", awardedMarks: 4, status: "marked" },
      { questionId: "a3", awardedMarks: 3, status: "marked" },
      { questionId: "b1", awardedMarks: 2, status: "marked" },
      { questionId: "b2", awardedMarks: 6, status: "marked" },
    ]);

    expect(result.questions.find((q) => q.questionId === "a1")?.counted).toBe(false);
    expect(result.questions.find((q) => q.questionId === "b1")?.counted).toBe(false);
    expect(result.summary.totalMaxMarks).toBe(14);
    expect(result.summary.totalAwardedMarks).toBe(13);
  });

  it("does not count unattempted/pending answers over higher attempts when marks tie by absence", () => {
    const questions: EvaluationQuestion[] = [
      { id: "q1", label: "Q1", maxMarks: 5, choiceGroupKey: "G", choiceGroupRequiredCount: 1 },
      { id: "q2", label: "Q2", maxMarks: 5, choiceGroupKey: "G", choiceGroupRequiredCount: 1 },
    ];

    const result = computeEvaluation(questions, [
      { questionId: "q1", awardedMarks: null, status: "pending" },
      { questionId: "q2", awardedMarks: 0, status: "marked" },
    ]);

    expect(result.questions.find((q) => q.questionId === "q2")?.counted).toBe(true);
    expect(result.summary.totalAwardedMarks).toBe(0);
  });

  it("reports attempted/correct/incorrect/unanswered/pending counts", () => {
    const questions: EvaluationQuestion[] = [
      { id: "q1", label: "Q1", maxMarks: 5 },
      { id: "q2", label: "Q2", maxMarks: 5 },
      { id: "q3", label: "Q3", maxMarks: 5 },
      { id: "q4", label: "Q4", maxMarks: 5 },
    ];

    const result = computeEvaluation(questions, [
      { questionId: "q1", awardedMarks: 5, status: "marked" }, // correct
      { questionId: "q2", awardedMarks: 3, status: "marked" }, // incorrect/partial
      { questionId: "q3", awardedMarks: 0, status: "marked" }, // incorrect
      { questionId: "q4", awardedMarks: null, status: "pending" }, // pending/unanswered
    ]);

    expect(result.summary.totalQuestions).toBe(4);
    expect(result.summary.attempted).toBe(3);
    expect(result.summary.correct).toBe(1);
    expect(result.summary.incorrect).toBe(2);
    expect(result.summary.unanswered).toBe(1);
    expect(result.summary.pending).toBe(1);
    expect(result.summary.totalMaxMarks).toBe(20);
    expect(result.summary.totalAwardedMarks).toBe(8);
    expect(result.summary.percentage).toBe(40);
  });

  it("keeps totals in code and handles needs-manual-review as pending-like but visible", () => {
    const questions: EvaluationQuestion[] = [
      { id: "q1", label: "Q1", maxMarks: 10 },
    ];

    const result = computeEvaluation(questions, [
      { questionId: "q1", awardedMarks: null, status: "needs_manual_review" },
    ]);

    expect(result.summary.needsManualReview).toBe(1);
    expect(result.summary.totalAwardedMarks).toBe(0);
    expect(result.questions[0]?.counted).toBe(true);
  });
});
