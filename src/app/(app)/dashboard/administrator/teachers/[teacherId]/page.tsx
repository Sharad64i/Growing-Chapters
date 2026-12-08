import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { TeacherProfileView } from "@/features/teachers/components/teacher-profile-view";
import {
  getTeacherAssignmentOptions,
  getTeacherProfile,
} from "@/features/teachers/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Teacher profile",
};

export const instant = false;

const BASE_PATH = "/dashboard/administrator/teachers";

export default async function TeacherProfilePage({
  params,
}: {
  params: Promise<{ teacherId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { teacherId } = await params;
  const [profile, options] = await Promise.all([
    getTeacherProfile(teacherId),
    getTeacherAssignmentOptions(),
  ]);

  if (!profile) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teacher profile"
        title={`${profile.teacher.first_name} ${profile.teacher.last_name}`}
        description={`Employee ${profile.teacher.employee_number}`}
        actions={
          <Button variant="outline" asChild>
            <Link href={BASE_PATH}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to directory
            </Link>
          </Button>
        }
      />

      <TeacherProfileView
        profile={profile}
        options={options}
        basePath={BASE_PATH}
        canManage
      />
    </div>
  );
}
