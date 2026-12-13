import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { primaryCta } from "@/features/marketing/components/site-header";

export function FinalCta() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="overflow-hidden rounded-[14px] bg-sidebar px-6 py-12 text-sidebar-foreground sm:px-12">
          <div className="max-w-2xl">
            <p className="text-[11px] font-medium tracking-[0.16em] text-sidebar-primary uppercase">
              Start here
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Give every student a next chapter.
            </h2>
            <p className="mt-4 text-sm leading-6 text-sidebar-foreground/70">
              Walk through the workspace with sample data, or sign in with a
              school account. Access is provisioned by the school, so there is
              nothing to register.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="h-10 bg-sidebar-primary px-4 text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                asChild
              >
                <Link href={primaryCta.href}>
                  {primaryCta.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-10 border-sidebar-border bg-transparent px-4 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                asChild
              >
                <Link href="/sign-in">Sign in</Link>
              </Button>
            </div>

            <p className="mt-4 text-[11px] text-sidebar-foreground/50">
              Preview accounts use fictional students and schools.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
