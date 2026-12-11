import Link from "next/link";
import { ClipboardList, Download, Paperclip } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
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
import { deleteHomeworkAction } from "@/features/homework/server/actions";
import type { HomeworkRecord } from "@/features/homework/server/queries";

function formatDue(value: string | null): string {
  if (!value) return "No due date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

type HomeworkListProps = {
  homeworks: HomeworkRecord[];
  editHref?: (homework: HomeworkRecord) => string;
  detailHref?: (homework: HomeworkRecord) => string;
  detailLabel?: string;
  showTeacher?: boolean;
  emptyMessage?: string;
};

export function HomeworkList({
  homeworks,
  editHref,
  detailHref,
  detailLabel,
  showTeacher = false,
  emptyMessage,
}: HomeworkListProps) {
  if (homeworks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {emptyMessage ?? "No homework has been set yet."}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Homework</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Due</TableHead>
            {showTeacher ? <TableHead>Set by</TableHead> : null}
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {homeworks.map((homework) => {
            const isEditable = Boolean(editHref && homework.canManage);

            return (
              <TableRow key={homework.id}>
                <TableCell className="max-w-sm">
                  <div className="flex items-start gap-2">
                    <ClipboardList
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium text-foreground">{homework.title}</p>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {homework.description}
                      </p>
                      {homework.attachment_path ? (
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Paperclip className="size-3" aria-hidden />
                          {homework.attachment_name ?? "Attachment"}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{homework.className}</div>
                  <div className="text-xs text-muted-foreground">
                    {homework.sectionName ?? "All sections"}
                  </div>
                </TableCell>
                <TableCell>
                  {homework.subjectName ?? (
                    <span className="text-muted-foreground">General</span>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap text-sm">
                  {formatDue(homework.due_at)}
                </TableCell>
                {showTeacher ? (
                  <TableCell>{homework.teacherName ?? "School"}</TableCell>
                ) : null}
                <TableCell>
                  <Badge variant={homework.published_at ? "default" : "outline"}>
                    {homework.published_at ? "Published" : "Draft"}
                  </Badge>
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
                          Attachment
                        </Link>
                      </Button>
                    ) : null}
                    {detailHref ? (
                      <Button asChild size="sm" variant="outline">
                        <Link href={detailHref(homework)}>
                          {detailLabel ?? (isEditable ? "Submissions" : "Open")}
                        </Link>
                      </Button>
                    ) : null}
                    {isEditable ? (
                      <Button asChild size="sm" variant="ghost">
                        <Link href={editHref!(homework)}>Edit</Link>
                      </Button>
                    ) : null}
                    {isEditable ? (
                      <DeleteForm
                        action={deleteHomeworkAction}
                        id={homework.id}
                        label="Delete"
                        confirmMessage={`Delete “${homework.title}”? Student submissions and attachments will also be removed.`}
                      />
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
