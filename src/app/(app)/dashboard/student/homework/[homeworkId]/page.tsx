import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Paperclip } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HomeworkSubmissionForm } from "@/features/homework/components/homework-submission-form";
import { getHomework, getMySubmission } from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { formatFileSize } from "@/lib/files";

export const metadata: Metadata = {
  title: "Homework",
};

export const instant = false;

function formatDateTime(value: string | null): string {
  if (!value) return "No due date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function StudentHomeworkDetailPage({
  params,
}: {
  params: Promise<{ homeworkId: string }>;
}) {
  await requireRoleAccess("student");

  const { homeworkId } = await params;
  const homework = await getHomework(homeworkId);

  if (!homework) {
    notFound();
  }

  const submission = await getMySubmission(homeworkId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title={homework.title}
        description={`${homework.className}${
          homework.sectionName ? ` · Section ${homework.sectionName}` : ""
        }${homework.subjectName ? ` · ${homework.subjectName}` : ""}`}
      />

      <SectionCard title="Instructions">
        <div className="space-y-3">
          <p className="text-sm whitespace-pre-wrap">{homework.description}</p>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>Due: {formatDateTime(homework.due_at)}</span>
            <Badge variant={homework.published_at ? "default" : "outline"}>
              {homework.published_at ? "Published" : "Draft"}
            </Badge>
            {homework.attachment_path ? (
              <Button asChild size="sm" variant="outline">
                <Link href={`/files/homework/${homework.id}`} prefetch={false}>
                  <Paperclip className="size-3.5" aria-hidden />
                  {homework.attachment_name ?? "Attachment"}
                  {homework.attachment_size
                    ? ` (${formatFileSize(homework.attachment_size)})`
                    : ""}
                </Link>
              </Button>
            ) : null}
            <Button asChild size="sm" variant="ghost">
              <Link href="/dashboard/student/homework">
                <Download className="size-3.5" aria-hidden />
                All homework
              </Link>
            </Button>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Your submission"
        description="Write your answer and/or attach your work. You can update it until your teacher reviews it."
      >
        <HomeworkSubmissionForm homeworkId={homework.id} submission={submission} />
      </SectionCard>
    </div>
  );
}
