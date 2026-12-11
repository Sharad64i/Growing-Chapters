import Link from "next/link";

import { SelectField, TextField } from "@/components/shared/form-controls";
import { Button } from "@/components/ui/button";
import type { StudyMaterialFilters as Filters } from "@/features/study-materials/schemas/study-material";
import type { StudyMaterialOptions } from "@/features/study-materials/server/queries";

type StudyMaterialFiltersProps = {
  options: StudyMaterialOptions;
  filters: Filters;
  resetHref?: string;
};

export function StudyMaterialFilters({
  options,
  filters,
  resetHref,
}: StudyMaterialFiltersProps) {
  return (
    <form method="get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
      <SelectField
        name="academic_year_id"
        label="Academic year"
        defaultValue={filters.academic_year_id ?? ""}
        emptyLabel="All years"
        options={options.years.map((year) => ({
          value: year.id,
          label: year.name,
        }))}
      />
      <SelectField
        name="class_id"
        label="Class"
        defaultValue={filters.class_id ?? ""}
        emptyLabel="All classes"
        options={options.classes.map((row) => ({
          value: row.id,
          label: `${row.level} · ${row.name}`,
        }))}
      />
      <SelectField
        name="section_id"
        label="Section"
        defaultValue={filters.section_id ?? ""}
        emptyLabel="All sections"
        options={options.sections.map((section) => {
          const row = options.classes.find((entry) => entry.id === section.class_id);
          return {
            value: section.id,
            label: row ? `${row.name} · ${section.name}` : section.name,
          };
        })}
      />
      <SelectField
        name="subject_id"
        label="Subject"
        defaultValue={filters.subject_id ?? ""}
        emptyLabel="All subjects"
        options={options.subjects.map((subject) => ({
          value: subject.id,
          label: subject.name,
        }))}
      />
      <TextField
        name="search"
        label="Search title"
        defaultValue={filters.search ?? ""}
        placeholder="Worksheet, revision…"
      />
      <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-5">
        <Button type="submit" size="sm">
          Apply filters
        </Button>
        <Button asChild size="sm" variant="ghost">
          <Link href={resetHref ?? ""}>Reset</Link>
        </Button>
      </div>
    </form>
  );
}
