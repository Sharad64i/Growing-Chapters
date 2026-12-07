import { CheckCircle2, Circle } from "lucide-react";

import { cn } from "cn";
import type { PreviewAssignment } from "@/features/dashboard/data/preview";

const statusLabel = {
  due_today: "Due today",
  upcoming: "Upcoming",
  submitted: "Submitted",
} as const;

const statusClasses = {
  due_today: "bg-destructive/10 text-destructive",
  upcoming: "bg-muted text-muted-foreground",
  submitted: "bg-success/10 text-success",
} as const;

export function AssignmentList({
  items,
}: {
  items: readonly PreviewAssignment[];
}) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const submitted = item.status === "submitted";

        return (
          <li key={item.title} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
            {submitted ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            ) : (
              <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground/60" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-medium text-foreground",
                  submitted && "text-muted-foreground line-through",
                )}
              >
                {item.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {item.subject} · {item.due}
              </p>
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                statusClasses[item.status],
              )}
            >
              {statusLabel[item.status]}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
