import Link from "next/link";
import { CheckCircle2, Download, Inbox, Paperclip } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { SubmissionReviewForm } from "@/features/homework/components/submission-review-form";
import type {
  HomeworkRecord,
  HomeworkSubmissionRecord,
} from "@/features/homework/server/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/lib/files";

function formatDateTime(value: string | null): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

type HomeworkDetailProps = {
  homework: HomeworkRecord;
  submissions: HomeworkSubmissionRecord[];
  backHref: string;
};

export function HomeworkDetail({
  homework,
  submissions,
  backHref,
}: HomeworkDetailProps) {
  return (
    <div className="space-y-6">
      <SectionCard
        title={homework.title}
        description={`${homework.className}${
          homework.sectionName ? ` · Section ${homework.sectionName}` : ""
        }${homework.subjectName ? ` · ${homework.subjectName}` : ""}`}
      >
        <div className="space-y-3">
          <p className="text-sm whitespace-pre-wrap">{homework.description}</p>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>Due: {formatDateTime(homework.due_at)}</span>
            <Badge variant={homework.published_at ? "default" : "outline"}>
              {homework.published_at ? "Published" : "Draft"}
            </Badge>
            {homework.attachment_path ? (
              <Button asChild size="sm" variant="outline">
                <Link
                  href={`/files/homework/${homework.id}`}
                  prefetch={false}
                >
                  <Paperclip className="size-3.5" aria-hidden />
                  {homework.attachment_name ?? "Attachment"}
                  {homework.attachment_size
                    ? ` (${formatFileSize(homework.attachment_size)})`
                    : ""}
                </Link>
              </Button>
            ) : null}
            <Button asChild size="sm" variant="ghost">
              <Link href={backHref}>Back to homework</Link>
            </Button>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Submissions"
        description={`${submissions.length} submission${
          submissions.length === 1 ? "" : "s"
        } received.`}
      >
        {submissions.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No submissions yet"
            description="Student answers and attachments will appear here once they submit."
          />
        ) : (
          <ul className="space-y-4">
            {submissions.map((submission) => (
              <li
                key={submission.id}
                className="rounded-lg border border-border p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{submission.studentName}</p>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        submission.status === "reviewed" ? "default" : "outline"
                      }
                    >
                      {submission.status === "reviewed" ? (
                        <>
                          <CheckCircle2 className="size-3" aria-hidden />
                          Reviewed
                        </>
                      ) : (
                        "Submitted"
                      )}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(submission.submitted_at)}
                    </span>
                  </div>
                </div>

                {submission.content ? (
                  <p className="mt-2 text-sm whitespace-pre-wrap">
                    {submission.content}
                  </p>
                ) : null}

                {submission.attachment_path ? (
                  <Button asChild size="sm" variant="outline" className="mt-2">
                    <Link
                      href={`/files/homework-submission/${submission.id}`}
                      prefetch={false}
                    >
                      <Download className="size-3.5" aria-hidden />
                      {submission.attachment_name ?? "Attachment"}
                      {submission.attachment_size
                        ? ` (${formatFileSize(submission.attachment_size)})`
                        : ""}
                    </Link>
                  </Button>
                ) : null}

                <div className="mt-3">
                  <SubmissionReviewForm
                    homeworkId={homework.id}
                    submissionId={submission.id}
                    studentName={submission.studentName}
                    feedback={submission.feedback}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
