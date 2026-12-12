export type GradeBand = {
  grade: string;
  minPercentage: number;
};

/**
 * School-wide display bands for exam results. The database stores the raw
 * marks; grades are derived so a later reporting slice can swap these bands for
 * a configurable grade scale without rewriting saved rows.
 */
export const GRADE_BANDS: readonly GradeBand[] = [
  { grade: "A+", minPercentage: 90 },
  { grade: "A", minPercentage: 80 },
  { grade: "B+", minPercentage: 70 },
  { grade: "B", minPercentage: 60 },
  { grade: "C+", minPercentage: 50 },
  { grade: "C", minPercentage: 40 },
  { grade: "D", minPercentage: 33 },
  { grade: "E", minPercentage: 0 },
];

export function percentageOf(
  obtained: number | null,
  maximum: number | null,
): number | null {
  if (obtained == null || maximum == null || maximum <= 0) return null;

  return Math.round((obtained / maximum) * 1000) / 10;
}

export function gradeForPercentage(percentage: number | null): string | null {
  if (percentage == null) return null;

  const band = GRADE_BANDS.find((entry) => percentage >= entry.minPercentage);

  return band?.grade ?? "E";
}

export type ExamResultStatus = "pass" | "fail" | "absent" | "pending";

export function resultStatus(input: {
  isAbsent: boolean;
  marks: number | null;
  passingMarks: number | null;
}): ExamResultStatus {
  if (input.isAbsent) return "absent";
  if (input.marks == null) return "pending";
  if (input.passingMarks == null) return "pass";

  return input.marks >= input.passingMarks ? "pass" : "fail";
}
