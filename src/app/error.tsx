"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] Unhandled error", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="flex min-h-svh items-center justify-center px-6">
      <div className="w-full max-w-md space-y-4 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-5" aria-hidden />
        </span>
        <div className="space-y-1.5">
          <h1 className="font-heading text-xl font-semibold">
            Something went wrong
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            An unexpected error interrupted this page. You can retry, or return
            to the dashboard.
          </p>
          {error.digest ? (
            <p className="font-mono text-[11px] text-muted-foreground">
              Reference: {error.digest}
            </p>
          ) : null}
        </div>
        <div className="flex justify-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator">Back to dashboard</Link>
          </Button>
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
