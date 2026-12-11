import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { HomeworkForm } from "@/features/homework/components/homework-form";
import { getHomeworkOptions } from "@/features/homework/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Set homework",
};

export const instant = false;

export default async function AdminNewHomeworkPage() {
  await requireRoleAccess("administrator");
  const options = await getHomeworkOptions();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Set homework"
        description="Publish homework for a class, with optional subject, due date and attachment."
      />

      <SectionCard title="Homework details" description="Only classes and subjects in this school are listed.">
        <HomeworkForm
          mode="create"
          options={options}
          cancelHref="/dashboard/administrator/homework"
        />
      </SectionCard>
    </div>
  );
}
