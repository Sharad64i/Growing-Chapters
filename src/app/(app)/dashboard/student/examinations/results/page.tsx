import type { Metadata } from "next";
import Link from "next/link";
import { Award } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listPublishedResultsForCurrentStudent } from "@/features/examinations/server/evaluation-queries";
import { formatExamDate } from "@/features/examinations/format";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "My test results" };
export const instant = false;

export default async function StudentExamResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireRoleAccess("student");
  const params = await searchParams;
  const from = params.from || "";
  const to = params.to || "";
  const { student, results } = await listPublishedResultsForCurrentStudent();

  if (!student) {
    return <EmptyState icon={Award} title="No student record linked" description="Your results appear once your student record is linked." />;
  }

  const filtered = results.filter((r) => {
    if (from && r.schedule.exam_date < from) return false;
    if (to && r.schedule.exam_date > to) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="My learning" title="My test results" description="Published evaluation results for your exams." />

      <SectionCard title="Filter by date" description="Show results within a date range.">
        <form className="flex flex-wrap gap-3 items-end">
          <label className="text-sm space-y-1">
            <span className="block text-muted-foreground">From</span>
            <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" />
          </label>
          <label className="text-sm space-y-1">
            <span className="block text-muted-foreground">To</span>
            <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" />
          </label>
          <Button type="submit" variant="outline">Apply</Button>
          <Button asChild variant="ghost"><Link href="/dashboard/student/examinations/results">Clear</Link></Button>
        </form>
      </SectionCard>

      <SectionCard title="Recent tests" description="Only your own published results are shown.">
        {filtered.length === 0 ? (
          <EmptyState icon={Award} title="No published results" description="Results will appear here after teachers publish evaluations." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(({ exam, schedule, subjectName, summary }) => {
              const pass = summary.totalMaxMarks > 0 ? summary.totalAwardedMarks / summary.totalMaxMarks >= 0.33 : null;
              const duration = `${schedule.start_time.slice(0, 5)} - ${schedule.end_time.slice(0, 5)}`;
              return (
                <div key={schedule.id} className="rounded-xl border border-border bg-background p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading font-semibold text-foreground">{exam.name}</p>
                      <p className="text-sm text-muted-foreground">{subjectName ?? "Subject"}</p>
                    </div>
                    <Badge variant={pass === null ? "outline" : pass ? "secondary" : "destructive"}>{pass === null ? "Pending" : pass ? "Pass" : "Fail"}</Badge>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-muted-foreground text-xs">Date</dt><dd>{formatExamDate(schedule.exam_date)}</dd></div>
                    <div><dt className="text-muted-foreground text-xs">Duration</dt><dd>{duration}</dd></div>
                    <div><dt className="text-muted-foreground text-xs">Marks</dt><dd>{summary.totalAwardedMarks} / {summary.totalMaxMarks}</dd></div>
                    <div><dt className="text-muted-foreground text-xs">Status</dt><dd>{summary.pending > 0 ? "Partially checked" : "Checked"}</dd></div>
                  </dl>
                  <Button asChild size="sm"><Link href={`/dashboard/student/examinations/results/${schedule.id}`}>See Result</Link></Button>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
