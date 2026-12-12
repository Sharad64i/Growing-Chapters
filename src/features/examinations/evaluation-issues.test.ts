import { describe, expect, it } from "vitest";
import { computeEvaluationIssues } from "./evaluation-issues";

const questions = [
  { id: "q1", label: "Q1", maxMarks: 5, choiceGroupKey: null, choiceGroupRequiredCount: null },
  { id: "q2", label: "Q2", maxMarks: 5, choiceGroupKey: "A", choiceGroupRequiredCount: 1 },
  { id: "q3", label: "Q3", maxMarks: 5, choiceGroupKey: "A", choiceGroupRequiredCount: 1 },
];

describe("computeEvaluationIssues", () => {
  it("flags unapproved model answers and missing marks", () => {
    const issues = computeEvaluationIssues({
      questions,
      evaluations: [],
      modelAnswers: [{ questionId: "q1", status: "draft" }],
      pages: [],
      mappings: [],
      studentIds: ["s1"],
    });
    expect(issues.some((i) => i.key === "unapproved_model:q1")).toBe(true);
    expect(issues.some((i) => i.key.includes("attempted_no_marks:s1:q1"))).toBe(true);
  });

  it("flags AI gap and similar-different marks", () => {
    const issues = computeEvaluationIssues({
      questions: [questions[0]!],
      evaluations: [
        { studentId: "s1", questionId: "q1", awardedMarks: 1, status: "marked", aiSuggestedMarks: 4, whatWasCorrect: "same correct explanation text", whatWasWrong: "" },
        { studentId: "s2", questionId: "q1", awardedMarks: 5, status: "marked", aiSuggestedMarks: 5, whatWasCorrect: "same correct explanation text", whatWasWrong: "" },
      ],
      modelAnswers: [{ questionId: "q1", status: "approved" }],
      pages: [],
      mappings: [],
      studentIds: ["s1", "s2"],
    });
    expect(issues.some((i) => i.key.startsWith("ai_gap:s1:q1"))).toBe(true);
    expect(issues.some((i) => i.key.startsWith("similar_different_marks:q1"))).toBe(true);
  });
});
