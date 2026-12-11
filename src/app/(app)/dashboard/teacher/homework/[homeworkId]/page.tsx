import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { HomeworkDetail } from "@/features/homework/components/homework-detail";
import { getHomework, listHomeworkSubmissions } from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Homework submissions",
};

export const instant = false;

export default async function TeacherHomeworkDetailPage({
  params,
}: {
  params: Promise<{ homeworkId: string }>;
}) {
  await requireRoleAccess("teacher");

  const { homeworkId } = await params;
  const homework = await getHomework(homeworkId);

  if (!homework) {
    notFound();
  }

  const submissions = await listHomeworkSubmissions(homeworkId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Homework submissions"
        description="Review student answers and leave feedback."
      />

      <HomeworkDetail
        homework={homework}
        submissions={submissions}
        backHref="/dashboard/teacher/homework"
      />
    </div>
  );
}
