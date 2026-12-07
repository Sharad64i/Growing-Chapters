import type { LucideIcon } from "lucide-react";

import { StatCard } from "@/components/shared/stat-card";
import type { PreviewStat } from "@/features/dashboard/data/preview";

type StatGridProps = {
  stats: readonly PreviewStat[];
  icons: readonly LucideIcon[];
};

export function StatGrid({ stats, icons }: StatGridProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat, index) => {
        const Icon = icons[index];

        if (!Icon) {
          return null;
        }

        return <StatCard key={stat.label} stat={stat} icon={Icon} />;
      })}
    </div>
  );
}
