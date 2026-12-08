import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { StudentProfileView } from "@/features/students/components/student-profile-view";
import { getStudentProfile } from "@/features/students/server/queries";
import { getCurrentTeacherPortalScope, teacherCanAccessStudent } from "@/features/teachers/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Student profile" };
export const instant = false;
const BASE_PATH = "/dashboard/teacher/students";

export default async function TeacherStudentProfilePage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  await requireRoleAccess("teacher");

  const { studentId } = await params;
  const [profile, scope] = await Promise.all([
    getStudentProfile(studentId),
    getCurrentTeacherPortalScope(),
  ]);

  if (!profile) notFound();
  if (!scope || !teacherCanAccessStudent(scope, profile.student)) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student profile"
        title={`${profile.student.first_name} ${profile.student.last_name}`}
        description={`Admission ${profile.student.admission_number}${
          profile.className
            ? ` · ${profile.className}${profile.sectionName ? ` · Section ${profile.sectionName}` : ""}`
            : ""
        }`}
        actions={
          <Button variant="outline" asChild>
            <Link href={BASE_PATH}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to students
            </Link>
          </Button>
        }
      />

      <StudentProfileView profile={profile} basePath={BASE_PATH} canManage={false} />
    </div>
  );
}
