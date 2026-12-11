import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Download } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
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
  listParentHomeworkChildren,
  listParentHomeworks,
  listStudentHomeworkSubmissions,
} from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Homework",
};

export const instant = false;

function firstParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = params[key];
  const entry = Array.isArray(value) ? value[0] : value;
  const trimmed = entry?.trim();
  return trimmed ? trimmed : undefined;
}

function formatDateTime(value: string | null): string {
  if (!value) return "No due date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function ParentHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("parent");

  const params = await searchParams;
  const requested = firstParam(params, "studentId");
  const children = await listParentHomeworkChildren();

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Progress" title="Homework" />
        <SectionCard title="No linked children">
          <EmptyState
            icon={ClipboardList}
            title="No linked children yet"
            description="A child's homework appears once a verified guardian link is in place."
          />
        </SectionCard>
      </div>
    );
  }

  const selected = children.find((child) => child.id === requested) ?? children[0];
  const [homeworks, submissions] = await Promise.all([
    listParentHomeworks(selected.id),
    listStudentHomeworkSubmissions(selected.id),
  ]);

  const submissionByHomework = new Map(
    submissions.map((submission) => [submission.homework_id, submission]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Homework"
        description={`Homework and submission status for ${selected.name}.`}
      />

      <SectionCard title="Switch child" description="Only verified linked children are shown.">
        <div className="flex flex-wrap gap-2">
          {children.map((child) => (
            <Button
              key={child.id}
              variant={child.id === selected.id ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={`/dashboard/parent/homework?studentId=${child.id}`}>
                {child.name}
              </Link>
            </Button>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Homework for this class"
        description="Only published homework for the child's current class and section."
      >
        {homeworks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No homework yet"
            description="When teachers set homework for this class, it will appear here."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Homework</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Submission</TableHead>
                  <TableHead className="text-right">Files</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {homeworks.map((homework) => {
                  const submission = submissionByHomework.get(homework.id);

                  return (
                    <TableRow key={homework.id}>
                      <TableCell className="max-w-sm">
                        <p className="font-medium">{homework.title}</p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {homework.description}
                        </p>
                      </TableCell>
                      <TableCell>
                        {homework.subjectName ?? (
                          <span className="text-muted-foreground">General</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {formatDateTime(homework.due_at)}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {submission ? (
                            <>
                              <Badge
                                variant={
                                  submission.status === "reviewed" ? "default" : "outline"
                                }
                              >
                                {submission.status === "reviewed" ? "Reviewed" : "Submitted"}
                              </Badge>
                              <p className="text-xs text-muted-foreground">
                                {formatDateTime(submission.submitted_at)}
                              </p>
                              {submission.feedback ? (
                                <p className="text-xs">
                                  <span className="font-medium">Feedback: </span>
                                  {submission.feedback}
                                </p>
                              ) : null}
                            </>
                          ) : (
                            <Badge variant="outline">Not submitted</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {homework.attachment_path ? (
                            <Button asChild size="sm" variant="outline">
                              <Link
                                href={`/files/homework/${homework.id}`}
                                prefetch={false}
                              >
                                <Download className="size-3.5" aria-hidden />
                                Brief
                              </Link>
                            </Button>
                          ) : null}
                          {submission?.attachment_path ? (
                            <Button asChild size="sm" variant="outline">
                              <Link
                                href={`/files/homework-submission/${submission.id}`}
                                prefetch={false}
                              >
                                <Download className="size-3.5" aria-hidden />
                                Work
                              </Link>
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
