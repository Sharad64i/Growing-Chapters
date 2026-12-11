import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { HomeworkList } from "@/features/homework/components/homework-list";
import { listStudentHomeworks } from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Homework",
};

export const instant = false;

export default async function StudentHomeworkPage() {
  await requireRoleAccess("student");

  const homeworks = await listStudentHomeworks();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title="Homework"
        description="Homework set for your class, with due dates and submission."
      />

      <SectionCard
        title="Assigned to my class"
        description="Only published homework for your current class and section appears here."
      >
        {homeworks.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No homework yet"
            description="When your teachers set homework for your class, it will appear here."
          />
        ) : (
          <HomeworkList
            homeworks={homeworks}
            showTeacher
            detailHref={(homework) => `/dashboard/student/homework/${homework.id}`}
          />
        )}
      </SectionCard>
    </div>
  );
}
