import Link from "next/link";

import { SelectField, TextField } from "@/components/shared/form-controls";
import { Button } from "@/components/ui/button";
import {
  evaluationCategories,
  evaluationCategoryLabels,
  type EvaluationFilters as Filters,
} from "@/features/evaluations/schemas/evaluation";
import type { EvaluationStudentOptions } from "@/features/evaluations/server/queries";

type EvaluationFiltersProps = {
  options: EvaluationStudentOptions;
  filters: Filters;
  resetHref?: string;
};

export function EvaluationFilters({
  options,
  filters,
  resetHref,
}: EvaluationFiltersProps) {
  return (
    <form
      method="get"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
    >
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
          const row = options.classes.find(
            (entry) => entry.id === section.class_id,
          );

          return {
            value: section.id,
            label: row ? `${row.name} · ${section.name}` : section.name,
          };
        })}
      />
      <SelectField
        name="category"
        label="Category"
        defaultValue={filters.category ?? ""}
        emptyLabel="All categories"
        options={evaluationCategories.map((category) => ({
          value: category,
          label: evaluationCategoryLabels[category],
        }))}
      />
      <TextField
        name="search"
        label="Search"
        defaultValue={filters.search ?? ""}
        placeholder="Student or title…"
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
