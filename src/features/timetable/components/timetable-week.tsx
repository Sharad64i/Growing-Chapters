import { DAY_OF_WEEK_LABELS } from "@/features/timetable/schemas/timetable";
import type { TimetableEntryWithRelations } from "@/features/timetable/server/queries";

type TimetableWeekGridProps = {
  entries: TimetableEntryWithRelations[];
  todayDayOfWeek?: number;
  days?: number[];
};

function toTimeLabel(value: string, fallback = "—"): string {
  if (!value) return fallback;
  const [hours, minutes, seconds] = value.split(":");
  const suffix = seconds ?? "00";
  return `${hours}:${minutes}:${suffix}`;
}

export function TimetableWeekGrid({ entries, todayDayOfWeek, days }: TimetableWeekGridProps) {
  const dayNumbers =
    days && days.length > 0
      ? days
      : [...new Set(entries.map((entry) => entry.day_of_week))].sort((a, b) => a - b);

  const maxPeriod = entries.reduce(
    (maximum, entry) => Math.max(maximum, entry.period_number),
    0,
  );

  const entriesByDay = new Map<number, TimetableEntryWithRelations[]>();

  for (const entry of entries) {
    const group = entriesByDay.get(entry.day_of_week) ?? [];
    group.push(entry);
    entriesByDay.set(entry.day_of_week, group);
  }

  if (dayNumbers.length === 0) {
    return null;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
          <tr>
            <th className="w-20 px-4 py-3 font-medium">Period</th>
            {dayNumbers.map((day) => (
              <th
                key={day}
                className={`px-4 py-3 font-medium ${
                  todayDayOfWeek === day ? "text-foreground" : ""
                }`}
              >
                {DAY_OF_WEEK_LABELS[day] ?? `Day ${day}`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {Array.from({ length: Math.max(maxPeriod, 1) }, (_, index) => index + 1).map(
            (period) => (
              <tr key={period}>
                <td className="px-4 py-3 font-medium text-muted-foreground">{period}</td>
                {dayNumbers.map((day) => {
                  const entry = (entriesByDay.get(day) ?? []).find(
                    (candidate) => candidate.period_number === period,
                  );

                  return (
                    <td key={day} className="px-4 py-3 align-top">
                      {entry ? (
                        <div className="space-y-1">
                          <p className="font-medium text-foreground">{entry.subjectName}</p>
                          <p className="text-xs text-muted-foreground">{entry.teacherName}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {toTimeLabel(entry.start_time)} – {toTimeLabel(entry.end_time)}
                          </p>
                          {entry.room ? (
                            <p className="text-xs text-muted-foreground">Room {entry.room}</p>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
