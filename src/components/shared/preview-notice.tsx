import { FlaskConical } from "lucide-react";

import { cn } from "cn";

type PreviewNoticeProps = {
  className?: string;
  compact?: boolean;
};

/**
 * Always visible on preview dashboards. This is deliberately explicit: sample
 * data must never be mistaken for a live school record.
 */
export function PreviewNotice({ className, compact = false }: PreviewNoticeProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-dashed border-border bg-muted/50 px-3 py-2 text-xs leading-5 text-muted-foreground",
        className,
      )}
    >
      <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <p>
        <span className="font-medium text-foreground">Preview build.</span>{" "}
        {compact
          ? "Sample data, not connected to a database yet."
          : "This dashboard uses realistic sample data for design review. It is not connected to Supabase and no records are stored."}
      </p>
    </div>
  );
}
