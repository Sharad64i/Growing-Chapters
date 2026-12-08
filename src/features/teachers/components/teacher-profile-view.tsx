import Link from "next/link";
import { BookOpen, Pencil, Users } from "lucide-react";

import { DeleteForm } from "@/components/shared/delete-form";
import { Disclosure } from "@/components/shared/disclosure";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AddTeacherClassForm,
  AddTeacherSubjectForm,
} from "@/features/teachers/components/teacher-assignment-forms";
import { TeacherInviteForm } from "@/features/teachers/components/teacher-invite-form";
import { TeacherStatusForm } from "@/features/teachers/components/teacher-status-form";
import {
  removeTeacherClassAssignmentAction,
  removeTeacherSubjectAssignmentAction,
} from "@/features/teachers/server/actions";
import type {
  TeacherAssignmentOptions,
  TeacherProfile,
} from "@/features/teachers/server/queries";
import { TEACHER_STATUS_LABELS } from "@/features/teachers/schemas/teacher";
import type { TeacherStatus } from "@/types/database";

const statusVariant: Record<
  TeacherStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  active: "default",
  on_leave: "secondary",
  inactive: "outline",
};

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{value || "Not recorded"}</dd>
    </div>
  );
}

export function TeacherProfileView({
  profile,
  options,
  basePath,
  canManage,
}: {
  profile: TeacherProfile;
  options: TeacherAssignmentOptions;
  basePath: string;
  canManage: boolean;
}) {
  const { teacher } = profile;

  return (
    <div className="space-y-6">
      <SectionCard
        title="Staff details"
        description="Profile, contact and employment information."
        action={
          canManage ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`${basePath}/${teacher.id}/edit`}>
                <Pencil className="size-3.5" aria-hidden />
                Edit profile
              </Link>
            </Button>
          ) : null
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant[teacher.status]}>
              {TEACHER_STATUS_LABELS[teacher.status]}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {teacher.employee_number}
            </span>
            {teacher.user_id ? (
              <Badge variant="outline">Account linked</Badge>
            ) : (
              <Badge variant="outline">No account</Badge>
            )}
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Email" value={teacher.email} />
            <Detail label="Phone" value={teacher.phone} />
            <Detail label="Joined on" value={teacher.joined_on} />
            <Detail label="Qualification" value={teacher.qualification} />
            <Detail label="Specialization" value={teacher.specialization} />
          </dl>
        </div>
      </SectionCard>

      {canManage ? (
        <SectionCard
          title="Account access"
          description="Invite this teacher to sign in with their own account."
        >
          {teacher.user_id ? (
            <p className="text-sm text-muted-foreground">
              This teacher already has a linked sign-in account.
            </p>
          ) : (
            <Disclosure summary="Send invitation">
              <TeacherInviteForm
                teacherId={teacher.id}
                defaultFirstName={teacher.first_name}
                defaultLastName={teacher.last_name}
                defaultEmail={teacher.email}
              />
            </Disclosure>
          )}
        </SectionCard>
      ) : null}

      <SectionCard
        title="Subject assignments"
        description="Subjects this teacher is responsible for."
      >
        <div className="space-y-3">
          {canManage ? (
            <Disclosure summary="Assign subject">
              <AddTeacherSubjectForm teacherId={teacher.id} options={options} />
            </Disclosure>
          ) : null}

          {profile.subjectAssignments.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No subject assignments"
              description="Assign subjects so the teacher's responsibilities are clear."
            />
          ) : (
            <div className="rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead>Code</TableHead>
                    <TableHead>Year</TableHead>
                    {canManage ? (
                      <TableHead className="text-right">Action</TableHead>
                    ) : null}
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
                      {canManage ? (
                        <TableCell className="text-right">
                          <DeleteForm
                            action={removeTeacherSubjectAssignmentAction}
                            fields={{
                              id: assignment.id,
                              teacher_id: teacher.id,
                            }}
                            label="Remove"
                            confirmMessage="Remove this subject assignment?"
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Class assignments"
        description="Classes and sections this teacher is mapped to."
      >
        <div className="space-y-3">
          {canManage ? (
            <Disclosure summary="Assign class">
              <AddTeacherClassForm teacherId={teacher.id} options={options} />
            </Disclosure>
          ) : null}

          {profile.classAssignments.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No class assignments"
              description="Map the teacher to the classes and sections they teach."
            />
          ) : (
            <div className="rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Class</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Year</TableHead>
                    {canManage ? (
                      <TableHead className="text-right">Action</TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profile.classAssignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell className="font-medium">
                        {assignment.className}
                      </TableCell>
                      <TableCell>
                        {assignment.sectionName ?? "All sections"}
                      </TableCell>
                      <TableCell>{assignment.academicYearName}</TableCell>
                      {canManage ? (
                        <TableCell className="text-right">
                          <DeleteForm
                            action={removeTeacherClassAssignmentAction}
                            fields={{
                              id: assignment.id,
                              teacher_id: teacher.id,
                            }}
                            label="Remove"
                            confirmMessage="Remove this class assignment?"
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SectionCard>

      {canManage ? (
        <SectionCard
          title="Status"
          description="Change availability without deleting the teacher record."
        >
          <TeacherStatusForm
            teacherId={teacher.id}
            currentStatus={teacher.status}
          />
        </SectionCard>
      ) : null}
    </div>
  );
}
