import Link from "next/link";

import { cn } from "cn";

const tabs = [
  { key: "structure", label: "Academic years", href: "/dashboard/administrator/academics" },
  {
    key: "classes",
    label: "Classes",
    href: "/dashboard/administrator/academics/classes",
  },
  {
    key: "sections",
    label: "Sections",
    href: "/dashboard/administrator/academics/sections",
  },
  {
    key: "subjects",
    label: "Subjects",
    href: "/dashboard/administrator/academics/subjects",
  },
] as const;

export type AcademicsTab = (typeof tabs)[number]["key"];

export function AcademicsNav({ active }: { active: AcademicsTab }) {
  return (
    <nav aria-label="Academic structure" className="border-b border-border">
      <ul className="-mb-px flex gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.key === active;

          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors",
                  isActive
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
