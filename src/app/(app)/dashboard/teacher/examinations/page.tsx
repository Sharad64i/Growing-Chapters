import type { Metadata } from "next";
import { Award } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { ExamScheduleList } from "@/features/examinations/components/exam-schedule-list";
import { getTeacherExamSchedules } from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Exam timetable",
};

export const instant = false;

export default async function TeacherExaminationsPage() {
  await requireRoleAccess("teacher");

  const result = await getTeacherExamSchedules();

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Assessment" title="Examinations" />
        <SectionCard title="No teacher profile linked">
          <EmptyState
            icon={Award}
            title="No teacher profile linked"
            description="Your exam timetable appears once your teacher profile is linked to your account."
          />
        </SectionCard>
      </div>
    );
  }

  const schedules = result.schedules;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment"
        title="Exam timetable"
        description={`Papers for classes you teach, ${result.teacher.first_name} ${result.teacher.last_name}.`}
      />

      <SectionCard
        title="Your exam papers"
        description="Read-only. School managers build and publish the exam timetable."
      >
        {schedules.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No exam papers scheduled"
            description="Papers for your classes will appear here once the school adds them to an exam."
          />
        ) : (
          <ExamScheduleList schedules={schedules} />
        )}
      </SectionCard>
    </div>
  );
}
