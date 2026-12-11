import Link from "next/link";
import { MessageSquare, Pencil, Share2 } from "lucide-react";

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
import { deleteEvaluationAction } from "@/features/evaluations/server/actions";
import type { EvaluationRecord } from "@/features/evaluations/server/queries";

const categoryLabels: Record<string, string> = {
  academic: "Academic progress",
  general: "General",
  attendance: "Attendance",
  report: "Term report",
  behaviour: "Behaviour",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
  }).format(date);
}

type EvaluationListProps = {
  evaluations: EvaluationRecord[];
  variant?: "table" | "cards";
  showStudent?: boolean;
  editHref?: (evaluation: EvaluationRecord) => string;
  emptyMessage?: string;
};

export function EvaluationList({
  evaluations,
  variant = "table",
  showStudent = true,
  editHref,
  emptyMessage,
}: EvaluationListProps) {
  if (evaluations.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {emptyMessage ?? "No evaluations recorded yet."}
      </p>
    );
  }

  if (variant === "cards") {
    return (
      <ul className="space-y-3">
        {evaluations.map((evaluation) => (
          <li
            key={evaluation.id}
            className="rounded-lg border border-border p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare
                  className="size-4 text-muted-foreground"
                  aria-hidden
                />
                <p className="font-medium">{evaluation.title}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                  {categoryLabels[evaluation.category] ?? evaluation.category}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {formatDate(evaluation.created_at)}
                </span>
              </div>
            </div>
            <p className="mt-2 text-sm whitespace-pre-wrap">{evaluation.body}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {evaluation.teacher_name ?? "School staff"}
            </p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            {showStudent ? <TableHead>Student</TableHead> : null}
            <TableHead>Evaluation</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Recorded</TableHead>
            <TableHead>Shared</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {evaluations.map((evaluation) => (
            <TableRow key={evaluation.id}>
              {showStudent ? (
                <TableCell>
                  <div className="font-medium">{evaluation.studentName}</div>
                  <div className="text-xs text-muted-foreground">
                    {evaluation.className ?? "No class"}
                    {evaluation.sectionName
                      ? ` · ${evaluation.sectionName}`
                      : ""}
                  </div>
                </TableCell>
              ) : null}
              <TableCell className="max-w-md">
                <p className="font-medium">{evaluation.title}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {evaluation.body}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {evaluation.teacher_name ?? "School staff"}
                </p>
              </TableCell>
              <TableCell>
                <Badge variant="outline">
                  {categoryLabels[evaluation.category] ?? evaluation.category}
                </Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap text-sm">
                {formatDate(evaluation.created_at)}
              </TableCell>
              <TableCell>
                {evaluation.visible_to_parent ? (
                  <Badge variant="default">
                    <Share2 className="size-3" aria-hidden />
                    Student & guardian
                  </Badge>
                ) : (
                  <Badge variant="outline">Staff only</Badge>
                )}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {editHref && evaluation.canEdit ? (
                    <>
                      <Button asChild size="sm" variant="outline">
                        <Link href={editHref(evaluation)}>
                          <Pencil className="size-3.5" aria-hidden />
                          Edit
                        </Link>
                      </Button>
                      <DeleteForm
                        action={deleteEvaluationAction}
                        id={evaluation.id}
                        label="Delete"
                        confirmMessage={`Delete “${evaluation.title}”? This cannot be undone.`}
                      />
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
