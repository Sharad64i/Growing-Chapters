import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "cn";
import type { PreviewStat } from "@/features/dashboard/data/preview";

type StatCardProps = {
  stat: PreviewStat;
  icon: LucideIcon;
};

const toneClasses = {
  positive: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning-foreground",
  critical: "bg-destructive/10 text-destructive",
  info: "bg-info/10 text-info",
  neutral: "bg-muted text-muted-foreground",
} as const;

export function StatCard({ stat, icon: Icon }: StatCardProps) {
  const trendIcon =
    stat.trend === "up" ? (
      <ArrowUpRight className="size-3.5" aria-hidden />
    ) : stat.trend === "down" ? (
      <ArrowDownRight className="size-3.5" aria-hidden />
    ) : (
      <Minus className="size-3.5" aria-hidden />
    );

  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-muted-foreground">
            {stat.label}
          </p>
          <p className="numeric font-heading text-2xl font-semibold tracking-tight text-foreground">
            {stat.value}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {stat.delta ? (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 font-medium",
                  stat.tone === "warning"
                    ? "text-warning-foreground"
                    : "text-success",
                )}
              >
                {trendIcon}
                {stat.delta}
              </span>
            ) : null}
            <span className="text-muted-foreground">{stat.detail}</span>
          </div>
        </div>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            toneClasses[stat.tone ?? "neutral"],
          )}
        >
          <Icon className="size-4.5" aria-hidden />
        </span>
      </CardContent>
    </Card>
  );
}
