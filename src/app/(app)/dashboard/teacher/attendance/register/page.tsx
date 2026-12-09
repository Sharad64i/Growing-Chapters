import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarCheck } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { AttendanceRegister } from "@/features/attendance/components/attendance-register";
import { getAttendanceRegister } from "@/features/attendance/server/queries";
import { Button } from "@/components/ui/button";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Attendance register" };
export const instant = false;

function value(
  params: Record<string, string | string[] | undefined>,
  key: string,
): string {
  const entry = params[key];
  return String(Array.isArray(entry) ? (entry[0] ?? "") : (entry ?? "")).trim();
}

export default async function TeacherAttendanceRegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleAccess("teacher");

  const params = await searchParams;
  const sessionId = value(params, "sessionId");
  const academicYearId = value(params, "academicYearId");
  const classId = value(params, "classId");
  const sectionId = value(params, "sectionId");
  const attendanceDate = value(params, "date");
  const sessionLabel = value(params, "sessionLabel") || "Daily";

  const hasTarget = Boolean(sessionId || (academicYearId && classId && attendanceDate));

  if (!hasTarget) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Teaching"
          title="Attendance register"
          description="Choose a class, section and date from the attendance page."
        />
        <SectionCard title="Register not selected">
          <EmptyState
            icon={CalendarCheck}
            title="No register selected"
            description="Open an assigned class from the attendance page to start marking students."
            action={
              <Button asChild>
                <Link href="/dashboard/teacher/attendance">Back to attendance</Link>
              </Button>
            }
          />
        </SectionCard>
      </div>
    );
  }

  const register = await getAttendanceRegister({
    sessionId: sessionId || undefined,
    academicYearId,
    classId,
    sectionId: sectionId || null,
    attendanceDate,
    sessionLabel,
  });

  if (!register) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Teaching"
          title="Attendance register"
          description="This register is not available to your account."
          actions={
            <Button variant="outline" asChild>
              <Link href="/dashboard/teacher/attendance">
                <ArrowLeft className="size-4" aria-hidden />
                Back
              </Link>
            </Button>
          }
        />
        <SectionCard title="Not authorised">
          <EmptyState
            icon={CalendarCheck}
            title="Attendance access is not available"
            description="Only the class teacher, or a subject teacher explicitly authorised for this session, can open this register."
          />
        </SectionCard>
      </div>
    );
  }

  const session = register.session;
  const resolvedYearId = session?.academic_year_id ?? academicYearId;
  const resolvedClassId = session?.class_id ?? classId;
  const resolvedSectionId = session?.section_id ?? (sectionId || null);
  const resolvedDate = session?.attendance_date ?? attendanceDate;
  const resolvedLabel = session?.session_label ?? sessionLabel;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Attendance register"
        description={`${register.className}${
          register.sectionName ? ` · Section ${register.sectionName}` : ""
        } · ${register.academicYearName}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/teacher/attendance">
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Link>
          </Button>
        }
      />

      {register.students.length === 0 ? (
        <SectionCard title="No enrolled students">
          <EmptyState
            icon={CalendarCheck}
            title="No students in this class"
            description="Students must be enrolled in this class and section before attendance can be recorded."
          />
        </SectionCard>
      ) : (
        <SectionCard
          title="Daily register"
          description="Mark each student and submit. Previous values are preserved in the correction history."
        >
          <AttendanceRegister
            key={session?.id ?? `${resolvedClassId}-${resolvedDate}-${resolvedLabel}`}
            sessionId={session?.id}
            academicYearId={resolvedYearId}
            classId={resolvedClassId}
            sectionId={resolvedSectionId}
            attendanceDate={resolvedDate}
            sessionLabel={resolvedLabel}
            className={register.className}
            sectionName={register.sectionName}
            sessionStatus={session?.status ?? null}
            students={register.students.map((student) => ({
              id: student.id,
              firstName: student.first_name,
              lastName: student.last_name,
              admissionNumber: student.admission_number,
              status: student.attendance?.status ?? "not_marked",
              note: student.attendance?.note ?? "",
            }))}
          />
        </SectionCard>
      )}
    </div>
  );
}
