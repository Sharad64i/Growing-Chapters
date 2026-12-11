import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { HomeworkForm } from "@/features/homework/components/homework-form";
import { getHomework, getHomeworkOptions } from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit homework",
};

export const instant = false;

export default async function AdminEditHomeworkPage({
  params,
}: {
  params: Promise<{ homeworkId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { homeworkId } = await params;
  const [homework, options] = await Promise.all([
    getHomework(homeworkId),
    getHomeworkOptions(),
  ]);

  if (!homework || !homework.canManage) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Edit homework"
        description="Update the instructions, due date, attachment or publish state."
      />

      <SectionCard title="Homework details">
        <HomeworkForm
          mode="edit"
          homework={homework}
          options={options}
          cancelHref="/dashboard/administrator/homework"
        />
      </SectionCard>
    </div>
  );
}
