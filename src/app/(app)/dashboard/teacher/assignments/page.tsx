import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { EmptyState } from "@/components/shared/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCurrentTeacherProfile } from "@/features/teachers/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { BookOpen, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "My assignments",
};

export const instant = false;

export default async function TeacherAssignmentsPage() {
  await requireRoleAccess("teacher");

  const profile = await getCurrentTeacherProfile();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="My assignments"
        description="Subjects and classes assigned to you for the academic year."
      />

      {!profile ? (
        <SectionCard
          title="No teacher profile linked"
          description="Your account is signed in, but no teacher record is linked to it yet."
        >
          <p className="text-sm text-muted-foreground">
            Ask a school administrator to link your teacher profile to your
            account.
          </p>
        </SectionCard>
      ) : (
        <>
          <SectionCard
            title="Subject assignments"
            description="Subjects you are responsible for."
          >
            {profile.subjectAssignments.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No subjects assigned"
                description="When an administrator assigns subjects to you, they will appear here."
              />
            ) : (
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Academic year</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profile.subjectAssignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell className="font-medium">
                          {assignment.subjectName}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {assignment.subjectCode}
                        </TableCell>
                        <TableCell>{assignment.academicYearName}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Class assignments"
            description="Classes and sections you teach."
          >
            {profile.classAssignments.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No classes assigned"
                description="When an administrator maps you to classes or sections, they will appear here."
              />
            ) : (
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Academic year</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profile.classAssignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell>{assignment.is_class_teacher ? "Class teacher" : "Subject teacher"}</TableCell>
                        <TableCell className="font-medium">
                          {assignment.className}
                        </TableCell>
                        <TableCell>
                          {assignment.sectionName ?? "All sections"}
                        </TableCell>
                        <TableCell>{assignment.subjectName ?? "—"}</TableCell>
                        <TableCell>{assignment.academicYearName}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}
