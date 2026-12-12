import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  examTypeLabel,
  formatExamDate,
} from "@/features/examinations/format";
import { type ExamResultStatus } from "@/features/examinations/grades";import type { ExamResultSummary } from "@/features/examinations/server/queries";

type ExamResultsProps = {
  summaries: ExamResultSummary[];
};

const STATUS_LABELS: Record<ExamResultStatus, string> = {
  pass: "Pass",
  fail: "Fail",
  absent: "Absent",
  pending: "Pending",
};

function statusVariant(
  status: ExamResultStatus,
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "fail") return "destructive";
  if (status === "pass") return "secondary";
  return "outline";
}

export function ExamResults({ summaries }: ExamResultsProps) {
  return (
    <div className="space-y-6">
      {summaries.map((summary) => (
        <div key={summary.exam.id} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-base font-semibold text-foreground">
              {summary.exam.name}
            </h3>
            <Badge variant="outline">
              {examTypeLabel(summary.exam.exam_type)}
            </Badge>
            <Badge variant={statusVariant(summary.status)}>
              {STATUS_LABELS[summary.status]}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatExamDate(summary.exam.starts_on)} –{" "}
              {formatExamDate(summary.exam.ends_on)}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-muted px-2.5 py-1">
              Total: {summary.obtained} / {summary.maximum}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1">
              Percentage: {summary.percentage ?? "—"}%
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1">
              Grade: {summary.grade ?? "—"}
            </span>
            {summary.absentCount > 0 ? (
              <span className="rounded-full bg-muted px-2.5 py-1">
                Absent papers: {summary.absentCount}
              </span>
            ) : null}
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Percentage</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.papers.map((paper) => (
                  <TableRow key={paper.scheduleId}>
                    <TableCell>
                      <div className="font-medium">{paper.subjectName}</div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {paper.subjectCode}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatExamDate(paper.examDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {paper.isAbsent
                        ? "Absent"
                        : paper.marks != null
                          ? `${paper.marks} / ${paper.maxMarks}`
                          : `— / ${paper.maxMarks}`}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {paper.percentage != null ? `${paper.percentage}%` : "—"}
                    </TableCell>
                    <TableCell>{paper.grade ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(paper.status)}>
                        {STATUS_LABELS[paper.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-56 text-sm text-muted-foreground">
                      {paper.remarks ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ))}
    </div>
  );
}
