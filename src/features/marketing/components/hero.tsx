import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  HeartHandshake,
  LayoutDashboard,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { heroFacts } from "@/features/marketing/content";
import { primaryCta } from "@/features/marketing/components/site-header";

const railIcons = [
  { icon: LayoutDashboard, active: true },
  { icon: Users, active: false },
  { icon: BookOpen, active: false },
  { icon: Award, active: false },
  { icon: HeartHandshake, active: false },
];

const stats = [
  { label: "Students", value: "428" },
  { label: "Attendance", value: "94%" },
  { label: "Open tasks", value: "7" },
];

const timetable = [
  { time: "09:00", subject: "Mathematics", room: "Room 204" },
  { time: "10:15", subject: "Physics", room: "Lab 2" },
  { time: "11:30", subject: "English", room: "Room 108" },
];

function ProductPreview() {
  return (
    <div className="surface min-w-0 overflow-hidden p-0">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
        </div>
        <span className="min-w-0 truncate text-[11px] text-muted-foreground">
          Northfield International School · 2026–27
        </span>
        <Badge variant="outline" className="shrink-0 text-[10px]">
          Sample data
        </Badge>
      </div>

      <div className="grid grid-cols-[44px_1fr]">
        <div className="flex flex-col items-center gap-3 border-r border-sidebar-border bg-sidebar py-3">
          {railIcons.map((item, index) => {
            const Icon = item.icon;

            return (
              <span
                key={index}
                className={`flex size-7 items-center justify-center rounded-md ${
                  item.active
                    ? "bg-sidebar-accent text-sidebar-primary"
                    : "text-sidebar-foreground/40"
                }`}
                aria-hidden
              >
                <Icon className="size-4" />
              </span>
            );
          })}
        </div>

        <div className="space-y-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                Administrator · Today
              </p>
              <p className="mt-0.5 font-heading text-lg font-medium">
                Good morning, Amara
              </p>
            </div>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold text-secondary-foreground">
              AO
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border bg-background px-2.5 py-2"
              >
                <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                <p className="numeric mt-0.5 font-heading text-base font-semibold">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-border bg-background p-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-xs font-medium">Mathematics · Unit 4</p>
              <p className="numeric text-xs font-semibold">
                82 <span className="text-muted-foreground">B+</span>
              </p>
            </div>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: "82%" }}
              />
            </span>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Published after evaluation review
            </p>
          </div>

          <div>
            <p className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              Today · Class 8 B
            </p>
            <ul className="mt-2 space-y-1.5">
              {timetable.map((row) => (
                <li
                  key={row.time}
                  className="flex items-center gap-3 rounded-md border border-border bg-background px-2.5 py-1.5"
                >
                  <span className="numeric w-10 shrink-0 text-[10px] text-muted-foreground">
                    {row.time}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    {row.subject}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    {row.room}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              <span className="size-1.5 shrink-0 rounded-full bg-accent-foreground" aria-hidden />
              <span className="sm:hidden">Student journey platform</span>
              <span className="hidden sm:inline">
                Student journey platform · Classes 1–12
              </span>
            </span>

            <h1 className="mt-6 font-heading text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Every student has a next chapter.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Next Chapter connects academic operations, assessment and the
              whole-child support around them into one workspace for
              administrators, teachers, students and families.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" className="h-10 px-4" asChild>
                <Link href={primaryCta.href}>
                  {primaryCta.label}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-10 px-4"
                asChild
              >
                <Link href="/sign-in">Sign in to your school</Link>
              </Button>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              {[
                "Role-based access",
                "Tenant-isolated data",
                "No public sign-up",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="size-1 rounded-full bg-border" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 lg:pl-4">
            <ProductPreview />
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              A preview of the administrator workspace. All figures are sample data.
            </p>
          </div>
        </div>

        <dl className="mt-14 grid gap-6 border-t border-border pt-8 sm:grid-cols-3">
          {heroFacts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {fact.label}
              </dt>
              <dd className="mt-1.5 font-heading text-lg font-medium">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
