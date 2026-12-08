import Link from "next/link";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { SelectField, TextField } from "@/components/shared/form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  STUDENT_STATUSES,
  STUDENT_STATUS_LABELS,
} from "@/features/students/schemas/student";
import type {
  StudentFormOptions,
  StudentListFilters,
  StudentPage,
} from "@/features/students/server/queries";
import type { StudentStatus } from "@/types/database";

function buildPageHref(
  basePath: string,
  filters: StudentListFilters,
  page: number,
): string {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.sectionId) params.set("sectionId", filters.sectionId);
  if (filters.status) params.set("status", filters.status);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();

  return query ? `${basePath}?${query}` : basePath;
}

const statusVariant: Record<
  StudentStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  active: "default",
  graduated: "secondary",
  transferred: "outline",
  withdrawn: "outline",
  suspended: "destructive",
};

export function StudentDirectory({
  page,
  filters,
  options,
  basePath,
  canManage,
}: {
  page: StudentPage;
  filters: StudentListFilters;
  options: StudentFormOptions;
  basePath: string;
  canManage: boolean;
}) {
  return (
    <div className="space-y-5">
      <form
        method="get"
        className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <TextField
          name="search"
          label="Search"
          placeholder="Name or admission number"
          defaultValue={filters.search}
          className="lg:col-span-2"
        />
        <SelectField
          name="classId"
          label="Class"
          emptyLabel="All classes"
          defaultValue={filters.classId}
          options={options.classes.map((entry) => ({
            value: entry.id,
            label: entry.name,
          }))}
        />
        <SelectField
          name="sectionId"
          label="Section"
          emptyLabel="All sections"
          defaultValue={filters.sectionId}
          options={options.sections.map((section) => ({
            value: section.id,
            label: `${
              options.classes.find((entry) => entry.id === section.class_id)
                ?.name ?? "Class"
            } · ${section.name}`,
          }))}
        />
        <SelectField
          name="status"
          label="Status"
          emptyLabel="All statuses"
          defaultValue={filters.status}
          options={STUDENT_STATUSES.map((status) => ({
            value: status,
            label: STUDENT_STATUS_LABELS[status],
          }))}
        />

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
          <Button type="submit">Apply filters</Button>
          <Button variant="outline" asChild>
            <Link href={basePath}>Reset</Link>
          </Button>
        </div>
      </form>

      {page.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description={
            page.total === 0
              ? "No student records yet. Add the first student to begin the directory."
              : "No student matches these filters. Try a different search or class."
          }
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Admission no.</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {page.items.map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <Link
                      href={`${basePath}/${student.id}`}
                      className="font-medium hover:underline"
                    >
                      {student.first_name} {student.last_name}
                    </Link>
                    {student.email ? (
                      <p className="text-xs text-muted-foreground">
                        {student.email}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {student.admission_number}
                  </TableCell>
                  <TableCell>
                    {student.className ? (
                      <span>
                        {student.className}
                        {student.sectionName
                          ? ` · ${student.sectionName}`
                          : ""}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not enrolled</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[student.status]}>
                      {STUDENT_STATUS_LABELS[student.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`${basePath}/${student.id}`}>View</Link>
                    </Button>
                    {canManage ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`${basePath}/${student.id}/edit`}>
                          Edit
                        </Link>
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {page.total === 0
            ? "No records"
            : `Showing ${(page.page - 1) * page.pageSize + 1}–${Math.min(
                page.page * page.pageSize,
                page.total,
              )} of ${page.total}`}
        </p>

        {page.totalPages > 1 ? (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link
                href={buildPageHref(basePath, filters, page.page - 1)}
                aria-disabled={page.page <= 1}
              >
                <ChevronLeft className="size-4" aria-hidden />
                Previous
              </Link>
            </Button>
            <span className="text-xs">
              Page {page.page} of {page.totalPages}
            </span>
            <Button variant="outline" size="sm" asChild>
              <Link
                href={buildPageHref(basePath, filters, page.page + 1)}
                aria-disabled={page.page >= page.totalPages}
              >
                Next
                <ChevronRight className="size-4" aria-hidden />
              </Link>
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
