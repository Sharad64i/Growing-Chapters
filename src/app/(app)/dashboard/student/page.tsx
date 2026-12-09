import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, ClipboardList, GraduationCap, Megaphone } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentStudentContext } from "@/features/students/server/current-student";
import { listAnnouncements } from "@/features/parents/server/queries";
import { getSchoolClient } from "@/lib/school-context";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Student dashboard" };
export const instant = false;

export default async function StudentDashboardPage() {
  await requireRoleAccess("student");
  const [studentCtx, announcements] = await Promise.all([
    getCurrentStudentContext(),
    listAnnouncements(["all", "students"]),
  ]);

  if (!studentCtx) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="My learning" title="Student dashboard" description="Your classes, assignments, and progress." />
        <SectionCard title="No student profile linked" description="Your account is signed in, but no student record is linked to it yet.">
          <p className="text-sm text-muted-foreground">Ask a school administrator to link your student profile to your account.</p>
        </SectionCard>
      </div>
    );
  }

  const { student, className, sectionName, academicYearName } = studentCtx;
  const { supabase, schoolId } = await getSchoolClient();

  const [{ data: assignments }, { data: results }, { data: attendance }] = await Promise.all([
    supabase.from("student_assignments").select("id,title,subject_name,due_date,status").eq("school_id", schoolId).or(`student_id.eq.${student.id}${student.class_id ? `,class_id.eq.${student.class_id}` : ""}`).order("due_date", { ascending: true }).limit(5),
    supabase.from("student_results").select("id,subject_name,assessment_name,score,max_score,grade").eq("school_id", schoolId).eq("student_id", student.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("student_attendance").select("id,status").eq("school_id", schoolId).eq("student_id", student.id).limit(200),
  ]);

  const attendanceRows = attendance ?? [];
  const present = attendanceRows.filter((a) => a.status === "present").length;
  const attendanceRate = attendanceRows.length ? Math.round((present / attendanceRows.length) * 100) : null;
  const pendingAssignments = (assignments ?? []).filter((a) => a.status === "assigned" || a.status === "overdue").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={academicYearName ? `My learning Â· ${academicYearName}` : "My learning"}
        title={`Welcome back, ${student.first_name}`}
        description={`${className ?? "Class not assigned"}${sectionName ? ` Â· Section ${sectionName}` : ""}${academicYearName ? ` Â· ${academicYearName}` : ""}`}
        actions={
          <Button variant="outline" size="lg" asChild>
            <Link href="/dashboard/student/assignments">My assignments <ArrowRight className="size-3.5" aria-hidden /></Link>
          </Button>
        }
      />

      <StatGrid
        stats={[
          { label: "Class", value: className ?? "â€”", detail: sectionName ? `Section ${sectionName}` : "Section not assigned", tone: "neutral" },
          { label: "Attendance", value: attendanceRate !== null ? `${attendanceRate}%` : "â€”", detail: attendanceRows.length ? `${present}/${attendanceRows.length} present` : "No attendance records yet", tone: "neutral" },
          { label: "Pending assignments", value: String(pendingAssignments), detail: "Assignments needing action", tone: pendingAssignments > 0 ? "warning" : "neutral" },
          { label: "Results", value: String((results ?? []).length), detail: "Recent published results", tone: "neutral" },
        ]}
        icons={[GraduationCap, CalendarDays, ClipboardList, BookOpen]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" title="Today's timetable" description="Your class schedule.">
          <EmptyState icon={CalendarDays} title="No timetable published" description="Your timetable will appear here when the school publishes it." />
        </SectionCard>

        <SectionCard title="Upcoming assignments" description="Assignments for you." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/student/assignments">View all</Link></Button>}>
          {(assignments ?? []).length === 0 ? (
            <EmptyState icon={ClipboardList} title="No assignments yet" description="Assignments will appear here when teachers publish them." />
          ) : (
            <ul className="divide-y divide-border">
              {(assignments ?? []).map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-foreground">{a.title}</p>
                      <p className="text-xs text-muted-foreground">{a.subject_name || "General"}{a.due_date ? ` Â· Due ${a.due_date}` : ""}</p>
                    </div>
                    <Badge variant="outline">{a.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Recent results" description="Published marks and grades." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/student/examinations">View all</Link></Button>}>
          {(results ?? []).length === 0 ? (
            <EmptyState icon={GraduationCap} title="No results yet" description="Published exam results will appear here." />
          ) : (
            <ul className="divide-y divide-border">
              {(results ?? []).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{r.assessment_name}</p>
                    <p className="text-xs text-muted-foreground">{r.subject_name}</p>
                  </div>
                  <p className="text-sm font-medium">{r.score ?? "â€”"}{r.max_score != null ? ` / ${r.max_score}` : ""}{r.grade ? ` (${r.grade})` : ""}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Announcements" description="School updates." action={<Button variant="ghost" size="sm" asChild><Link href="/dashboard/student/notifications">View all</Link></Button>}>
          {announcements.length === 0 ? (
            <EmptyState icon={Megaphone} title="No announcements" description="School announcements will appear here." />
          ) : (
            <ul className="divide-y divide-border">
              {announcements.slice(0, 4).map((a) => (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium text-foreground">{a.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{a.body}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}


