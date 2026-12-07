import Link from "next/link";
import { FileQuestion } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-svh items-center justify-center px-6">
      <div className="w-full max-w-md space-y-4 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <FileQuestion className="size-5" aria-hidden />
        </span>
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
            404
          </p>
          <h1 className="font-heading text-xl font-semibold">
            This page does not exist
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            The link may be out of date, or the module has not been built yet.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/administrator">Return to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
