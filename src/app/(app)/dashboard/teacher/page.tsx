import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentTeacherProfile, getCurrentTeacherPortalScope } from "@/features/teachers/server/queries";
import { listStudentsForTeacher } from "@/features/students/server/queries";
import { listAnnouncements } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Teacher dashboard" };
export const instant = false;

export default async function TeacherDashboardPage() {
  await requireRoleAccess("teacher");

  const [profile, scope, announcements] = await Promise.all([
    getCurrentTeacherProfile(),
    getCurrentTeacherPortalScope(),
    listAnnouncements(["all", "staff"]),
  ]);

  const studentCount = scope && scope.classSectionPairs.length > 0
    ? (await listStudentsForTeacher({ page: 1 }, { classSectionPairs: scope.classSectionPairs })).total
    : 0;

  const classCount = new Set((scope?.classSectionPairs ?? []).map((p) => `${p.classId}:${p.sectionId ?? "all"}`)).size;
  const subjectCount = new Set((scope?.subjectIds ?? [])).size;
  const classTeacherCount = scope?.classTeacherPairs.length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching overview"
        title={profile ? `Welcome back, ${profile.teacher.first_name}` : "Teacher dashboard"}
        description="Your assignments, students, and school updates in one place."
        actions={
          <Button variant="outline" size="lg" asChild>
            <Link href="/dashboard/teacher/assignments">My assignments <ArrowRight className="size-3.5" aria-hidden /></Link>
          </Button>
        }
      />

      {!profile || !scope ? (
        <SectionCard title="No teacher profile linked" description="Your account is signed in, but no teacher record is linked to it yet.">
          <p className="text-sm text-muted-foreground">Ask a school administrator to link your teacher profile to your account.</p>
        </SectionCard>
      ) : (
        <>
          <StatGrid
            stats={[
              { label: "Assigned classes", value: String(classCount), detail: "Class/section assignments", tone: "neutral" },
              { label: "Subjects", value: String(subjectCount), detail: "Subjects you teach", tone: "neutral" },
              { label: "Students in scope", value: String(studentCount), detail: "Students in assigned classes", tone: "neutral" },
              { label: "Class teacher roles", value: String(classTeacherCount), detail: "Homeroom responsibilities", tone: classTeacherCount > 0 ? "positive" : "neutral" },
            ]}
            icons={[GraduationCap, BookOpen, Users, Users]}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="Assigned classes & sections" description="Where you teach or serve as class teacher." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/teacher/students">My students</Link></Button>}>
              {profile.classAssignments.length === 0 ? (
                <EmptyState icon={Users} title="No class assignments" description="When an administrator assigns you to classes or sections, they will appear here." />
              ) : (
                <ul className="divide-y divide-border">
                  {profile.classAssignments.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium text-foreground">{a.className}{a.sectionName ? ` Â· Section ${a.sectionName}` : " Â· All sections"}</p>
                        <p className="text-xs text-muted-foreground">{a.subjectName ?? (a.is_class_teacher ? "Class teacher" : "Assignment")} Â· {a.academicYearName}</p>
                      </div>
                      <Badge variant={a.is_class_teacher ? "default" : "secondary"}>{a.is_class_teacher ? "Class teacher" : "Subject teacher"}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Assigned subjects" description="Subjects you are responsible for." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/teacher/assignments">View all</Link></Button>}>
              {profile.subjectAssignments.length === 0 && profile.classAssignments.filter(a => a.subjectName).length === 0 ? (
                <EmptyState icon={BookOpen} title="No subjects assigned" description="Subject assignments will appear here." />
              ) : (
                <ul className="divide-y divide-border">
                  {profile.subjectAssignments.map((a) => (
                    <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-foreground">{a.subjectName}</p>
                      <p className="text-xs text-muted-foreground">{a.subjectCode} Â· {a.academicYearName}</p>
                    </li>
                  ))}
                  {profile.classAssignments.filter(a => a.subjectName && !profile.subjectAssignments.some(s => s.subject_id === a.subject_id)).map((a) => (
                    <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-medium text-foreground">{a.subjectName}</p>
                      <p className="text-xs text-muted-foreground">{a.className}{a.sectionName ? ` Â· ${a.sectionName}` : ""} Â· {a.academicYearName}</p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <SectionCard title="Upcoming classes & exams" description="Schedule and exam data appear when available.">
              <EmptyState icon={GraduationCap} title="No schedule data yet" description="Timetable and exam scheduling will appear here when the school publishes them." />
            </SectionCard>
            <SectionCard title="Pending evaluations" description="Homework and submission reviews.">
              <EmptyState icon={BookOpen} title="No pending evaluations" description="Submissions awaiting review will appear here." />
            </SectionCard>
            <SectionCard title="Notices & announcements" description="School updates." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/teacher/notifications">View all</Link></Button>}>
              {announcements.length === 0 ? <p className="text-sm text-muted-foreground">No announcements yet.</p> : (
                <ul className="divide-y divide-border">{announcements.slice(0,4).map((a) => (<li key={a.id} className="py-3 first:pt-0 last:pb-0"><p className="text-sm font-medium text-foreground">{a.title}</p><p className="mt-1 text-xs text-muted-foreground line-clamp-2">{a.body}</p></li>))}</ul>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}



