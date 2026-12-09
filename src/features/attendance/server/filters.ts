export type AttendanceSearchParams = Record<
  string,
  string | string[] | undefined
>;

export type AttendanceFilters = {
  academicYearId?: string;
  classId?: string;
  sectionId?: string;
  date?: string;
  fromDate?: string;
  toDate?: string;
  studentId?: string;
};

function first(value: string | string[] | undefined): string | undefined {
  const entry = Array.isArray(value) ? value[0] : value;
  const trimmed = entry?.trim();
  return trimmed ? trimmed : undefined;
}

function dateValue(value: string | string[] | undefined): string | undefined {
  const entry = first(value);
  return entry && /^\d{4}-\d{2}-\d{2}$/.test(entry) ? entry : undefined;
}

export function parseAttendanceFilters(
  params: AttendanceSearchParams,
): AttendanceFilters {
  return {
    academicYearId: first(params.academicYearId),
    classId: first(params.classId),
    sectionId: first(params.sectionId),
    date: dateValue(params.date),
    fromDate: dateValue(params.fromDate),
    toDate: dateValue(params.toDate),
    studentId: first(params.studentId),
  };
}

export function attendanceHref(
  basePath: string,
  filters: AttendanceFilters,
): string {
  const params = new URLSearchParams();

  if (filters.academicYearId) params.set("academicYearId", filters.academicYearId);
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.sectionId) params.set("sectionId", filters.sectionId);
  if (filters.date) params.set("date", filters.date);
  if (filters.fromDate) params.set("fromDate", filters.fromDate);
  if (filters.toDate) params.set("toDate", filters.toDate);
  if (filters.studentId) params.set("studentId", filters.studentId);

  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
