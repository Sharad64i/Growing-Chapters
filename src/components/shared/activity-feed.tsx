import { cn } from "cn";
import type { PreviewActivity, PreviewTone } from "@/features/dashboard/data/preview";

const dotTone: Record<PreviewTone, string> = {
  positive: "bg-success",
  warning: "bg-warning",
  critical: "bg-destructive",
  info: "bg-info",
  neutral: "bg-border",
};

export function ActivityFeed({
  items,
}: {
  items: readonly PreviewActivity[];
}) {
  return (
    <ol className="space-y-0">
      {items.map((item, index) => (
        <li key={item.title} className="relative flex gap-3 pb-5 last:pb-0">
          {index < items.length - 1 ? (
            <span
              className="absolute top-3 bottom-0 left-[5px] w-px bg-border"
              aria-hidden
            />
          ) : null}
          <span
            className={cn(
              "relative mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ring-card",
              dotTone[item.tone ?? "neutral"],
            )}
            aria-hidden
          />
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-medium text-foreground">{item.title}</p>
            <p className="text-sm leading-5 text-muted-foreground">
              {item.detail}
            </p>
            <p className="text-xs text-muted-foreground/80">{item.time}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
