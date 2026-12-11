import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { HomeworkForm } from "@/features/homework/components/homework-form";
import { HomeworkList } from "@/features/homework/components/homework-list";
import {
  getHomeworkOptions,
  listTeacherHomeworks,
} from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Homework",
};

export const instant = false;

export default async function TeacherHomeworkPage() {
  await requireRoleAccess("teacher");

  const [options, homeworks] = await Promise.all([
    getHomeworkOptions(),
    listTeacherHomeworks(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Homework"
        description="Set homework for the classes you teach, then review and give feedback on submissions."
      />

      {!options.teacherId || options.classes.length === 0 ? (
        <SectionCard
          title="No teaching assignments yet"
          description="Homework is set against the classes you teach."
        >
          <EmptyState
            icon={ClipboardList}
            title="Nothing to set homework for yet"
            description="Ask a school administrator to assign you to a class and academic year. You can then set homework here."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Set new homework"
          description="Only classes and subjects assigned to you are listed."
        >
          <HomeworkForm
            mode="create"
            options={options}
            cancelHref="/dashboard/teacher/homework"
          />
        </SectionCard>
      )}

      <SectionCard
        title="Homework for my classes"
        description="Includes your drafts. Published homework is visible to students and guardians."
      >
        {homeworks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No homework yet"
            description="Set your first homework using the form above."
          />
        ) : (
          <HomeworkList
            homeworks={homeworks}
            showTeacher
            detailLabel="Submissions"
            editHref={(homework) => `/dashboard/teacher/homework/${homework.id}/edit`}
            detailHref={(homework) => `/dashboard/teacher/homework/${homework.id}`}
          />
        )}
      </SectionCard>
    </div>
  );
}
