import { cn } from "cn";

type BarDatum = {
  label: string;
  value: number;
};

type MiniBarChartProps = {
  data: readonly BarDatum[];
  totalLabel?: string;
  totalValue?: string;
  className?: string;
};

export function MiniBarChart({
  data,
  totalLabel,
  totalValue,
  className,
}: MiniBarChartProps) {
  const max = Math.max(...data.map((item) => item.value), 1);
  const summary = data
    .map((item) => `${item.label}: ${item.value}`)
    .join(", ");

  return (
    <div className={cn("space-y-4", className)}>
      <div
        className="flex h-44 items-end gap-1.5 sm:gap-2"
        role="img"
        aria-label={`Students by class. ${summary}`}
      >
        {data.map((item) => {
          const height = Math.max((item.value / max) * 100, 4);

          return (
            <div
              key={item.label}
              className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2"
            >
              <div className="group relative flex flex-1 items-end">
                <div
                  className="w-full rounded-t-[3px] bg-primary/85 transition-colors group-hover:bg-primary"
                  style={{ height: `${height}%` }}
                  title={`${item.label}: ${item.value} students`}
                />
              </div>
              <span className="text-center text-[10px] font-medium text-muted-foreground">
                {item.label.replace("Class ", "")}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
        <span className="text-muted-foreground">
          {totalLabel ?? "Total students"}
        </span>
        <span className="numeric font-medium text-foreground">
          {totalValue ?? data.reduce((sum, item) => sum + item.value, 0)}
        </span>
      </div>
    </div>
  );
}

type ProgressBarProps = {
  label: string;
  value: number;
  max?: number;
  detail?: string;
  tone?: "positive" | "warning" | "critical" | "info" | "neutral";
  showValue?: boolean;
};

const progressTone = {
  positive: "bg-success",
  warning: "bg-warning",
  critical: "bg-destructive",
  info: "bg-info",
  neutral: "bg-primary",
} as const;

export function ProgressBar({
  label,
  value,
  max = 100,
  detail,
  tone = "neutral",
  showValue = true,
}: ProgressBarProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">{label}</span>
        {showValue ? (
          <span className="numeric text-xs text-muted-foreground">
            {value}
            {max === 100 ? "%" : `/${max}`}
          </span>
        ) : null}
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label}
      >
        <div
          className={cn("h-full rounded-full", progressTone[tone])}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {detail ? (
        <p className="text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </div>
  );
}

type AttendanceBarProps = {
  present: number;
  absent: number;
  late: number;
  total: number;
};

export function AttendanceBar({
  present,
  absent,
  late,
  total,
}: AttendanceBarProps) {
  const presentPercentage = (present / total) * 100;
  const latePercentage = (late / total) * 100;
  const absentPercentage = (absent / total) * 100;

  return (
    <div className="space-y-3">
      <div
        className="flex h-3 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${present} days present, ${late} late, ${absent} absent out of ${total} school days`}
      >
        <div className="bg-success" style={{ width: `${presentPercentage}%` }} />
        <div className="bg-warning" style={{ width: `${latePercentage}%` }} />
        <div
          className="bg-destructive"
          style={{ width: `${absentPercentage}%` }}
        />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-success" aria-hidden />
            Present
          </dt>
          <dd className="numeric mt-0.5 font-medium text-foreground">
            {present} days
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-warning" aria-hidden />
            Late
          </dt>
          <dd className="numeric mt-0.5 font-medium text-foreground">
            {late} day
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-destructive" aria-hidden />
            Absent
          </dt>
          <dd className="numeric mt-0.5 font-medium text-foreground">
            {absent} days
          </dd>
        </div>
      </dl>
    </div>
  );
}
