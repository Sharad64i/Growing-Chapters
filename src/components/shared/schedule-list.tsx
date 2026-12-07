import { Clock, MapPin } from "lucide-react";

import { cn } from "cn";
import type { PreviewScheduleItem } from "@/features/dashboard/data/preview";

type ScheduleListProps = {
  items: readonly PreviewScheduleItem[];
  highlightIndex?: number;
};

export function ScheduleList({ items, highlightIndex = 1 }: ScheduleListProps) {
  return (
    <ol className="divide-y divide-border">
      {items.map((item, index) => {
        const highlighted = index === highlightIndex;

        return (
          <li
            key={`${item.time}-${item.title}`}
            className={cn(
              "flex gap-4 py-3 first:pt-0 last:pb-0",
              highlighted && "-mx-2 rounded-lg bg-accent/50 px-2",
            )}
          >
            <div className="flex w-12 shrink-0 flex-col items-start gap-1 pt-0.5">
              <span className="numeric text-xs font-medium text-foreground">
                {item.time}
              </span>
              <Clock className="size-3 text-muted-foreground" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-medium text-foreground">
                  {item.title}
                </p>
                {highlighted ? (
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                    Next
                  </span>
                ) : null}
              </div>
              <p className="text-sm leading-5 text-muted-foreground">
                {item.detail}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground/80">
                <MapPin className="size-3" aria-hidden />
                {item.location}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
