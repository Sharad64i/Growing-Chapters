import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { AttendanceStatusBadge } from "@/features/attendance/components/attendance-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getParentPortalContext, getVerifiedLinkedStudent, listAssignmentsForStudent, listAttendanceForStudent, listFeedbackForStudent, listResultsForStudent } from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";
import { CalendarCheck, ClipboardList, GraduationCap, MessageSquare } from "lucide-react";

export const metadata: Metadata = { title: "Child progress" };
export const instant = false;

export default async function ChildProgressPage({ params }: { params: Promise<{ studentId: string }> }) {
  await requireRoleAccess("parent");
  const { studentId } = await params;
  const verified = await getVerifiedLinkedStudent(studentId);
  if (!verified) notFound();

  const [portal, attendance, assignments, results, feedback] = await Promise.all([
    getParentPortalContext(),
    listAttendanceForStudent(studentId),
    listAssignmentsForStudent(studentId),
    listResultsForStudent(studentId),
    listFeedbackForStudent(studentId),
  ]);

  const { student } = verified;
  const siblings = (portal?.linkedStudents ?? []).filter((s) => s.id !== student.id);
  const marked = attendance.filter((a) => a.status !== "not_marked");
  const present = marked.filter((a) => a.status === "present").length;
  const late = marked.filter((a) => a.status === "late").length;
  const rate =
    marked.length > 0 ? Math.round(((present + late) / marked.length) * 100) : null;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Child progress" title={`${student.first_name} ${student.last_name}`} description={`${student.className ?? "Class not assigned"}${student.sectionName ? ` · Section ${student.sectionName}` : ""}`} actions={<Button variant="outline" asChild><Link href="/dashboard/parent"><ArrowLeft className="size-4" aria-hidden />Back</Link></Button>} />

      {siblings.length > 0 ? (
        <SectionCard title="Switch child" description="View another linked child.">
          <div className="flex flex-wrap gap-2">
            {siblings.map((child) => (
              <Button key={child.id} variant="outline" size="sm" asChild>
                <Link href={`/dashboard/parent/children/${child.id}`}>{child.first_name} {child.last_name}</Link>
              </Button>
            ))}
          </div>
        </SectionCard>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SectionCard title="Attendance"><p className="text-2xl font-semibold">{rate !== null ? `${rate}%` : "—"}</p><p className="text-xs text-muted-foreground">{marked.length > 0 ? `${present + late}/${marked.length} marked sessions attended` : "No marked attendance yet"}</p></SectionCard>
        <SectionCard title="Assignments"><p className="text-2xl font-semibold">{assignments.length}</p><p className="text-xs text-muted-foreground">Records visible to you</p></SectionCard>
        <SectionCard title="Results"><p className="text-2xl font-semibold">{results.length}</p><p className="text-xs text-muted-foreground">Published results</p></SectionCard>
        <SectionCard title="Feedback"><p className="text-2xl font-semibold">{feedback.length}</p><p className="text-xs text-muted-foreground">Teacher feedback items</p></SectionCard>
      </div>

      <SectionCard title="Attendance" description="Recent attendance records.">
        {attendance.length === 0 ? <EmptyState icon={CalendarCheck} title="No attendance records" description="Attendance records will appear here when the school records them." /> : (
          <div className="rounded-lg border border-border"><Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Note</TableHead></TableRow></TableHeader><TableBody>{attendance.map((a) => (<TableRow key={a.id}><TableCell>{a.attendance_date}</TableCell><TableCell><AttendanceStatusBadge status={a.status} /></TableCell><TableCell className="text-muted-foreground">{a.note || "—"}</TableCell></TableRow>))}</TableBody></Table></div>
        )}
      </SectionCard>

      <SectionCard title="Assignments" description="Assignments and submission status.">
        {assignments.length === 0 ? <EmptyState icon={ClipboardList} title="No assignments" description="Assignments for this student will appear here." /> : (
          <div className="rounded-lg border border-border"><Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Subject</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{assignments.map((a) => (<TableRow key={a.id}><TableCell className="font-medium">{a.title}</TableCell><TableCell>{a.subject_name || "—"}</TableCell><TableCell>{a.due_date || "—"}</TableCell><TableCell><Badge variant="outline">{a.status}</Badge></TableCell></TableRow>))}</TableBody></Table></div>
        )}
      </SectionCard>

      <SectionCard title="Examination results & marks" description="Published results for this student.">
        {results.length === 0 ? <EmptyState icon={GraduationCap} title="No results yet" description="Published exam results and marks will appear here." /> : (
          <div className="rounded-lg border border-border"><Table><TableHeader><TableRow><TableHead>Assessment</TableHead><TableHead>Subject</TableHead><TableHead>Score</TableHead><TableHead>Grade</TableHead></TableRow></TableHeader><TableBody>{results.map((r) => (<TableRow key={r.id}><TableCell className="font-medium">{r.assessment_name}<div className="text-xs text-muted-foreground">{r.term || ""}</div></TableCell><TableCell>{r.subject_name}</TableCell><TableCell>{r.score ?? "—"}{r.max_score != null ? ` / ${r.max_score}` : ""}</TableCell><TableCell>{r.grade || "—"}</TableCell></TableRow>))}</TableBody></Table></div>
        )}
      </SectionCard>

      <SectionCard title="Teacher feedback & reports" description="Feedback shared with parents.">
        {feedback.length === 0 ? <EmptyState icon={MessageSquare} title="No feedback yet" description="Teacher feedback and academic reports shared with you will appear here." /> : (
          <ul className="space-y-3">{feedback.map((f) => (<li key={f.id} className="rounded-lg border border-border p-4"><div className="flex flex-wrap items-center gap-2"><p className="font-medium text-foreground">{f.title}</p><Badge variant="outline">{f.category}</Badge></div><p className="mt-2 text-sm leading-6 text-muted-foreground">{f.body}</p><p className="mt-2 text-xs text-muted-foreground">{f.teacher_name ? `${f.teacher_name} · ` : ""}{new Date(f.created_at).toLocaleDateString()}</p></li>))}</ul>
        )}
      </SectionCard>
    </div>
  );
}
