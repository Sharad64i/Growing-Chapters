import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  examTypeLabel,
  formatExamDate,
  formatExamTimeRange,
} from "@/features/examinations/format";
import type { ExamScheduleWithRelations } from "@/features/examinations/server/queries";

type ExamScheduleListProps = {
  schedules: ExamScheduleWithRelations[];
  showClassName?: boolean;
};

type ExamGroup = {
  examId: string;
  examName: string;
  examType: string;
  startsOn: string;
  endsOn: string;
  published: boolean;
  rows: ExamScheduleWithRelations[];
};

function groupByExam(schedules: ExamScheduleWithRelations[]): ExamGroup[] {
  const groups = new Map<string, ExamGroup>();

  for (const schedule of schedules) {
    const existing = groups.get(schedule.exam_id);

    if (existing) {
      existing.rows.push(schedule);
      continue;
    }

    groups.set(schedule.exam_id, {
      examId: schedule.exam_id,
      examName: schedule.examName,
      examType: schedule.examType,
      startsOn: schedule.examStartsOn,
      endsOn: schedule.examEndsOn,
      published: schedule.examPublishedAt !== null,
      rows: [schedule],
    });
  }

  return [...groups.values()];
}

export function ExamScheduleList({
  schedules,
  showClassName = true,
}: ExamScheduleListProps) {
  const groups = groupByExam(schedules);

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.examId} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-base font-semibold text-foreground">
              {group.examName}
            </h3>
            <Badge variant="outline">{examTypeLabel(group.examType)}</Badge>
            <Badge variant={group.published ? "secondary" : "outline"}>
              {group.published ? "Published" : "Draft"}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatExamDate(group.startsOn)} – {formatExamDate(group.endsOn)}
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Subject</TableHead>
                  {showClassName ? <TableHead>Class</TableHead> : null}
                  <TableHead>Time</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Marks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.rows.map((schedule) => (
                  <TableRow key={schedule.id}>
                    <TableCell className="whitespace-nowrap font-medium">
                      {formatExamDate(schedule.exam_date)}
                    </TableCell>
                    <TableCell>{schedule.subjectName}</TableCell>
                    {showClassName ? (
                      <TableCell>
                        {schedule.className}
                        {schedule.sectionName
                          ? ` · ${schedule.sectionName}`
                          : " · Whole class"}
                      </TableCell>
                    ) : null}
                    <TableCell className="whitespace-nowrap">
                      {formatExamTimeRange(schedule.start_time, schedule.end_time)}
                    </TableCell>
                    <TableCell>{schedule.room ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {schedule.max_marks}
                      {schedule.passing_marks != null
                        ? ` · pass ${schedule.passing_marks}`
                        : ""}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ))}
    </div>
  );
}
