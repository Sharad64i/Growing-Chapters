import Link from "next/link";

import { DeleteForm } from "@/components/shared/delete-form";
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
  formatExamDate,
  formatExamTimeRange,
} from "@/features/examinations/format";
import { deleteExamScheduleAction } from "@/features/examinations/server/actions";
import type { ExamScheduleWithRelations } from "@/features/examinations/server/queries";

type ExamScheduleTableProps = {
  schedules: ExamScheduleWithRelations[];
  editHref: (schedule: ExamScheduleWithRelations) => string;
};

export function ExamScheduleTable({
  schedules,
  editHref,
}: ExamScheduleTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Class</TableHead>
            <TableHead>Time</TableHead>
            <TableHead>Room</TableHead>
            <TableHead>Marks</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {schedules.map((schedule) => (
            <TableRow key={schedule.id}>
              <TableCell className="whitespace-nowrap font-medium">
                {formatExamDate(schedule.exam_date)}
              </TableCell>
              <TableCell>
                <div className="font-medium">{schedule.subjectName}</div>
                <div className="font-mono text-xs text-muted-foreground">
                  {schedule.subjectCode}
                </div>
              </TableCell>
              <TableCell>
                {schedule.className}
                {schedule.sectionName ? ` · ${schedule.sectionName}` : " · Whole class"}
              </TableCell>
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
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={editHref(schedule)}>Edit</Link>
                  </Button>
                  <DeleteForm
                    action={deleteExamScheduleAction}
                    id={schedule.id}
                    fields={{ exam_id: schedule.exam_id }}
                    label="Delete"
                    confirmMessage={`Delete the ${schedule.subjectName} paper for ${schedule.className}?`}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
