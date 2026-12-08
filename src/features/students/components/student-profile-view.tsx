import Link from "next/link";
import {
  BookOpen,
  FileText,
  HeartHandshake,
  Pencil,
} from "lucide-react";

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
import { GuardianForm } from "@/features/students/components/guardian-form";
import { InviteStudentForm } from "@/features/accounts/components/invite-student-form";
import { UploadDocumentForm } from "@/features/students/components/upload-document-form";
import {
  ENROLLMENT_STATUS_LABELS,
  GENDER_LABELS,
  GUARDIAN_RELATIONSHIP_LABELS,
  STUDENT_DOCUMENT_TYPE_LABELS,
  STUDENT_STATUS_LABELS,
} from "@/features/students/schemas/student";
import type { StudentProfile } from "@/features/students/server/queries";
import {
  archiveStudentAction,
  deleteDocumentAction,
  removeGuardianAction,
} from "@/features/students/server/actions";
import type { StudentStatus } from "@/types/database";

const statusVariant: Record<
  StudentStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  active: "default",
  graduated: "secondary",
  transferred: "outline",
  withdrawn: "outline",
  suspended: "destructive",
};

function formatDate(value: string | null): string {
  if (!value) {
    return "Not recorded";
  }

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatBytes(value: number | null): string {
  if (!value) {
    return "Unknown size";
  }

  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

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

export function StudentProfileView({
  profile,
  basePath,
  canManage,
}: {
  profile: StudentProfile;
  basePath: string;
  canManage: boolean;
}) {
  const { student } = profile;

  return (
    <div className="space-y-6">
      <SectionCard
        title="Personal details"
        description="Identity, admission and current placement."
        action={
          canManage ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`${basePath}/${student.id}/edit`}>
                <Pencil className="size-3.5" aria-hidden />
                Edit profile
              </Link>
            </Button>
          ) : null
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant[student.status]}>
              {STUDENT_STATUS_LABELS[student.status]}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {student.admission_number}
            </span>
            {profile.className ? (
              <Badge variant="outline">
                {profile.className}
                {profile.sectionName ? ` · ${profile.sectionName}` : ""}
              </Badge>
            ) : (
              <Badge variant="outline">Not enrolled</Badge>
            )}
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Date of birth" value={formatDate(student.date_of_birth)} />
            <Detail label="Gender" value={GENDER_LABELS[student.gender]} />
            <Detail label="Blood group" value={student.blood_group} />
            <Detail label="Admitted" value={formatDate(student.admission_date)} />
            <Detail label="Email" value={student.email} />
            <Detail label="Phone" value={student.phone} />
            <Detail
              label="Emergency contact"
              value={student.emergency_contact_name}
            />
            <Detail
              label="Emergency phone"
              value={student.emergency_contact_phone}
            />
            <Detail label="Address" value={student.address} />
          </dl>
        </div>
      </SectionCard>

      {canManage ? (
        <SectionCard title="Portal access" description="Invite this student to sign in to their own account.">
          {student.user_id ? (
            <p className="text-sm text-muted-foreground">This student already has a linked sign-in account.</p>
          ) : (
            <Disclosure summary="Send student invitation">
              <InviteStudentForm studentId={student.id} defaultFirstName={student.first_name} defaultLastName={student.last_name} />
            </Disclosure>
          )}
        </SectionCard>
      ) : null}

      <SectionCard
        title="Guardians"
        description="Family contacts linked to this student."
      >
        <div className="space-y-3">
          {canManage ? (
            <Disclosure summary="Link guardian">
              <GuardianForm studentId={student.id} />
            </Disclosure>
          ) : null}

          {profile.guardians.length === 0 ? (
            <EmptyState
              icon={HeartHandshake}
              title="No guardians linked"
              description="Link a parent or guardian so the school has a family contact."
            />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {profile.guardians.map((guardian) => (
                <li
                  key={guardian.linkId}
                  className="flex flex-wrap items-center justify-between gap-3 p-3"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {guardian.first_name} {guardian.last_name}
                      <Badge variant="outline">
                        {GUARDIAN_RELATIONSHIP_LABELS[guardian.relationship]}
                      </Badge>
                      {guardian.isPrimary ? <Badge>Primary</Badge> : null}
                      {guardian.isEmergencyContact ? (
                        <Badge variant="secondary">Emergency</Badge>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[guardian.email, guardian.phone, guardian.occupation]
                        .filter(Boolean)
                        .join(" · ") || "No contact details"}
                    </p>
                  </div>

                  {canManage ? (
                    <DeleteForm
                      action={removeGuardianAction}
                      fields={{
                        link_id: guardian.linkId,
                        student_id: student.id,
                      }}
                      label="Remove"
                      confirmMessage="Remove this guardian link? The person stays in the guardian directory."
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Academic history"
        description="Every year this student has been placed in a class."
      >
        {profile.enrollments.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No academic history yet"
            description="Enrol the student in a class to start their academic record."
          />
        ) : (
          <div className="rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Year</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profile.enrollments.map((enrollment) => (
                  <TableRow key={enrollment.id}>
                    <TableCell className="font-medium">
                      {enrollment.academicYearName}
                    </TableCell>
                    <TableCell>
                      {enrollment.className}
                      {enrollment.sectionName
                        ? ` · ${enrollment.sectionName}`
                        : ""}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {ENROLLMENT_STATUS_LABELS[enrollment.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(enrollment.start_date)} –{" "}
                      {enrollment.end_date
                        ? formatDate(enrollment.end_date)
                        : "present"}
                    </TableCell>
                    <TableCell className="max-w-64 whitespace-normal text-xs text-muted-foreground">
                      {enrollment.notes || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Documents"
        description="Private files such as certificates, identity proofs and medical records."
      >
        <div className="space-y-3">
          {canManage ? (
            <Disclosure summary="Upload document">
              <UploadDocumentForm studentId={student.id} />
            </Disclosure>
          ) : null}

          {profile.documents.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents"
              description="Upload the student's birth certificate or other records to keep everything in one place."
            />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {profile.documents.map((document) => (
                <li
                  key={document.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {document.title}
                      <Badge variant="outline">
                        {STUDENT_DOCUMENT_TYPE_LABELS[document.document_type]}
                      </Badge>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {document.file_name} · {formatBytes(document.size_bytes)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {document.downloadUrl ? (
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={document.downloadUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Unavailable
                      </span>
                    )}
                    {canManage ? (
                      <DeleteForm
                        action={deleteDocumentAction}
                        fields={{
                          document_id: document.id,
                          student_id: student.id,
                        }}
                        label="Remove"
                        confirmMessage={`Remove ${document.title}? The file is deleted permanently.`}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SectionCard>

      {canManage ? (
        <SectionCard
          title="Archive student"
          description="Archiving removes the student from the active directory but keeps their history."
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              The record and its documents stay available to administrators.
            </p>
            <DeleteForm
              action={archiveStudentAction}
              id={student.id}
              label="Archive student"
              confirmMessage={`Archive ${student.first_name} ${student.last_name}? They will no longer appear in the active directory.`}
            />
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
