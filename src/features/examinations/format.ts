import { EXAM_TYPE_LABELS } from "@/features/examinations/schemas/examination";
import type { ExamType } from "@/types/database";

export function formatExamDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatExamTime(value: string): string {
  return value.slice(0, 5);
}

export function formatExamTimeRange(start: string, end: string): string {
  return `${formatExamTime(start)} – ${formatExamTime(end)}`;
}

export function examTypeLabel(type: ExamType | string): string {
  return EXAM_TYPE_LABELS[type as ExamType] ?? "Other";
}

export function examStatusLabel(publishedAt: string | null): string {
  return publishedAt ? "Published" : "Draft";
}
