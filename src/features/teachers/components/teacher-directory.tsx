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
  TEACHER_STATUSES,
  TEACHER_STATUS_LABELS,
} from "@/features/teachers/schemas/teacher";
import type {
  TeacherListFilters,
  TeacherPage,
} from "@/features/teachers/server/queries";
import type { TeacherStatus } from "@/types/database";

function buildPageHref(
  basePath: string,
  filters: TeacherListFilters,
  page: number,
): string {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();

  return query ? `${basePath}?${query}` : basePath;
}

const statusVariant: Record<
  TeacherStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  active: "default",
  on_leave: "secondary",
  inactive: "outline",
};

export function TeacherDirectory({
  page,
  filters,
  basePath,
  canManage,
}: {
  page: TeacherPage;
  filters: TeacherListFilters;
  basePath: string;
  canManage: boolean;
}) {
  return (
    <div className="space-y-5">
      <form
        method="get"
        className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <TextField
          name="search"
          label="Search"
          placeholder="Name, email or employee number"
          defaultValue={filters.search}
          className="lg:col-span-2"
        />
        <SelectField
          name="status"
          label="Status"
          emptyLabel="All statuses"
          defaultValue={filters.status}
          options={TEACHER_STATUSES.map((status) => ({
            value: status,
            label: TEACHER_STATUS_LABELS[status],
          }))}
        />

        <div className="flex items-end gap-2">
          <Button type="submit">Apply filters</Button>
          <Button variant="outline" asChild>
            <Link href={basePath}>Reset</Link>
          </Button>
        </div>
      </form>

      {page.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teachers found"
          description={
            page.total === 0
              ? "No teacher records yet. Add the first teacher to begin the directory."
              : "No teacher matches these filters. Try a different search."
          }
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Teacher</TableHead>
                <TableHead>Employee no.</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {page.items.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell>
                    <Link
                      href={`${basePath}/${teacher.id}`}
                      className="font-medium hover:underline"
                    >
                      {teacher.fullName}
                    </Link>
                    {teacher.email ? (
                      <p className="text-xs text-muted-foreground">
                        {teacher.email}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {teacher.employee_number}
                  </TableCell>
                  <TableCell>
                    {teacher.specialization || (
                      <span className="text-muted-foreground">Not set</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[teacher.status]}>
                      {TEACHER_STATUS_LABELS[teacher.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`${basePath}/${teacher.id}`}>View</Link>
                    </Button>
                    {canManage ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`${basePath}/${teacher.id}/edit`}>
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
