import { GraduationCap } from "lucide-react";

const columns = [
  {
    title: "Platform",
    links: [
      { label: "Academic operations", href: "#platform" },
      { label: "Assessment and feedback", href: "#platform" },
      { label: "Student support", href: "#platform" },
      { label: "Future readiness", href: "#platform" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Who we are", href: "#who-we-are" },
      { label: "How it works", href: "#how-it-works" },
      { label: "Security and trust", href: "#security" },
      { label: "Build status", href: "#status" },
    ],
  },
  {
    title: "Access",
    links: [
      { label: "Sign in", href: "/sign-in" },
      { label: "Open workspace", href: "/dashboard" },
      { label: "Parents and guardians", href: "#portals" },
      { label: "Frequently asked questions", href: "#faq" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
                <GraduationCap className="size-5" aria-hidden />
              </span>
              <span className="font-heading text-sm font-semibold tracking-tight">
                Next Chapter
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              One connected workspace for the academic, personal and future
              journey of every student, from Class 1 to Class 12.
            </p>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Access is provisioned by each school. There is no public
              registration.
            </p>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-[11px] font-medium tracking-[0.14em] text-foreground uppercase">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <a
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Next Chapter. All rights reserved.</p>
          <p>Student journey platform · Classes 1 to 12</p>
        </div>
      </div>
    </footer>
  );
}
