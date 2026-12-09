import { Badge } from "@/components/ui/badge";
import {
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_TONES,
  type AttendanceStatus,
} from "@/features/attendance/schemas/attendance";

export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  return (
    <Badge variant={ATTENDANCE_STATUS_TONES[status]}>
      {ATTENDANCE_STATUS_LABELS[status]}
    </Badge>
  );
}
