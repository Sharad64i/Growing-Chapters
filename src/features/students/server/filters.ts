import { STUDENT_STATUSES } from "@/features/students/schemas/student";
import type { StudentListFilters } from "@/features/students/server/queries";
import type { StudentStatus } from "@/types/database";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw) {
    return undefined;
  }

  const trimmed = raw.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Reads the directory filters from the URL. Unknown values are ignored so a
 * crafted link cannot make the query builder accept arbitrary input.
 */
export function parseStudentFilters(params: SearchParams): StudentListFilters {
  const status = firstValue(params.status);
  const pageValue = Number.parseInt(firstValue(params.page) ?? "1", 10);

  return {
    search: firstValue(params.search),
    classId: firstValue(params.classId),
    sectionId: firstValue(params.sectionId),
    status: STUDENT_STATUSES.includes(status as StudentStatus)
      ? (status as StudentStatus)
      : undefined,
    page: Number.isFinite(pageValue) && pageValue > 0 ? pageValue : 1,
  };
}
