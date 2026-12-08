import { ChevronRight } from "lucide-react";

import { cn } from "cn";

/**
 * Native disclosure used for inline create/edit forms. It needs no JavaScript,
 * keeps focus handling for free, and works on every browser we support.
 */
export function Disclosure({
  summary,
  children,
  className,
  tone = "default",
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  tone?: "default" | "muted";
}) {
  return (
    <details
      className={cn(
        "group rounded-lg border border-border",
        tone === "muted" ? "bg-muted/30" : "bg-card",
        className,
      )}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/40 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-3.5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden
        />
        {summary}
      </summary>
      <div className="border-t border-border p-4">{children}</div>
    </details>
  );
}
