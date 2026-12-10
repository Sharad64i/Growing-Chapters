"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import { FormMessage, SelectField, TextField } from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { saveTimetableEntryAction } from "@/features/timetable/server/actions";
import { initialFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { DAY_OF_WEEK_LABELS } from "@/features/timetable/schemas/timetable";
import type { TimetableOptionSet, TimetableEntryWithRelations } from "@/features/timetable/server/queries";

type TimetableEntryFormProps = {
  mode: "create" | "edit";
  entry?: TimetableEntryWithRelations | null;
  options: TimetableOptionSet;
};

export function TimetableEntryForm({ mode, entry, options }: TimetableEntryFormProps) {
  const [state, formAction] = useActionState(saveTimetableEntryAction, initialFormState);

  const defaultAcademicYearId = entry?.academic_year_id ?? options.currentYear?.id ?? "";
  const defaultClassId = entry?.class_id ?? "";
  const defaultSectionId = entry?.section_id ?? "";
  const defaultSubjectId = entry?.subject_id ?? "";
  const defaultTeacherId = entry?.teacher_id ?? "";
  const defaultDayOfWeek = entry?.day_of_week ?? 1;
  const defaultPeriod = entry?.period_number ?? 1;
  const defaultStartTime = entry ? (entry.start_time.length === 5 ? `${entry.start_time}:00` : entry.start_time) : "08:00";
  const defaultEndTime = entry ? (entry.end_time.length === 5 ? `${entry.end_time}:00` : entry.end_time) : "09:00";
  const defaultRoom = entry?.room ?? "";

  const [selectedYearId, setSelectedYearId] = useState(defaultAcademicYearId);
  const [selectedClassId, setSelectedClassId] = useState(defaultClassId);
  const [selectedSectionId, setSelectedSectionId] = useState(defaultSectionId);

  const sections = options.sections.filter(
    (section) =>
      (!selectedClassId || section.class_id === selectedClassId) &&
      (!selectedYearId || section.academic_year_id === selectedYearId),
  );

  return (
    <form action={formAction} className="space-y-4">
      {mode === "edit" && entry ? <input type="hidden" name="id" value={entry.id} /> : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <SelectField
          name="academic_year_id"
          label="Academic year"
          required
          value={selectedYearId}
          onChange={(event) => {
            setSelectedYearId(event.target.value);
            setSelectedSectionId("");
          }}
          options={options.years.map((year) => ({ value: year.id, label: year.name }))}
        />
        <SelectField
          name="class_id"
          label="Class"
          required
          value={selectedClassId}
          onChange={(event) => {
            setSelectedClassId(event.target.value);
            setSelectedSectionId("");
          }}
          options={options.classes.map((entryRow) => ({ value: entryRow.id, label: `${entryRow.level} · ${entryRow.name}` }))}
        />
        <SelectField
          name="section_id"
          label="Section"
          required
          value={selectedSectionId}
          onChange={(event) => setSelectedSectionId(event.target.value)}
          emptyLabel={selectedClassId ? "Select a section" : "Select a class first"}
          disabled={!selectedClassId}
          options={sections.map((section) => ({ value: section.id, label: section.name }))}
        />
        <SelectField
          name="subject_id"
          label="Subject"
          required
          defaultValue={defaultSubjectId}
          options={options.subjects.map((subject) => ({ value: subject.id, label: `${subject.code} · ${subject.name}` }))}
        />
        <SelectField
          name="teacher_id"
          label="Teacher"
          required
          defaultValue={defaultTeacherId}
          options={options.teachers
            .filter((teacher) => teacher.status !== "inactive")
            .map((teacher) => ({
              value: teacher.id,
              label: `${teacher.first_name} ${teacher.last_name}`.trim(),
            }))}
        />
        <SelectField
          name="day_of_week"
          label="Day of week"
          required
          defaultValue={String(defaultDayOfWeek)}
          options={[1, 2, 3, 4, 5, 6, 7].map((day) => ({ value: String(day), label: DAY_OF_WEEK_LABELS[day] }))}
        />
        <TextField
          name="period_number"
          label="Period number"
          required
          type="number"
          min={1}
          defaultValue={String(defaultPeriod)}
        />
        <TextField
          name="start_time"
          label="Start time"
          required
          type="time"
          defaultValue={defaultStartTime}
        />
        <TextField
          name="end_time"
          label="End time"
          required
          type="time"
          defaultValue={defaultEndTime}
        />
        <TextField
          name="room"
          label="Room"
          hint="Optional. Leave empty to use the section room."
          maxLength={20}
          defaultValue={defaultRoom}
        />
      </div>

      <FormMessage state={state} />

      <div className="flex items-center gap-2">
        <SubmitButton>{mode === "create" ? "Create timetable entry" : "Save timetable entry"}</SubmitButton>
        {mode === "create" ? (
          <Button type="button" variant="outline" asChild>
            <Link href="/dashboard/administrator/timetable">Cancel</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
