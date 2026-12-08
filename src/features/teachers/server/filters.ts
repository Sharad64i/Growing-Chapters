import { TEACHER_STATUSES } from "@/features/teachers/schemas/teacher";
import type { TeacherStatus } from "@/types/database";

type SearchParams = Record<string, string | string[] | undefined>;

export type TeacherListFilters = {
  search?: string;
  status?: TeacherStatus;
  page?: number;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw) {
    return undefined;
  }

  const trimmed = raw.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Reads teacher directory filters from the URL. Unknown values are ignored so a
 * crafted link cannot make the query builder accept arbitrary input.
 */
export function parseTeacherFilters(params: SearchParams): TeacherListFilters {
  const status = firstValue(params.status);
  const pageValue = Number.parseInt(firstValue(params.page) ?? "1", 10);

  return {
    search: firstValue(params.search),
    status: TEACHER_STATUSES.includes(status as TeacherStatus)
      ? (status as TeacherStatus)
      : undefined,
    page: Number.isFinite(pageValue) && pageValue > 0 ? pageValue : 1,
  };
}
