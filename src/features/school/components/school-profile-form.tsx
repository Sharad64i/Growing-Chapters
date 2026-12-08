"use client";

import { useActionState } from "react";

import {
  FormMessage,
  SelectField,
  TextField,
} from "@/components/shared/form-controls";
import { SubmitButton } from "@/components/shared/submit-button";
import { updateSchoolProfileAction } from "@/features/school/server/actions";
import { initialFormState } from "@/lib/form-state";
import type { SchoolRow } from "@/types/database";

const commonTimezones = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Paris",
  "Africa/Lagos",
  "Africa/Nairobi",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];

const locales = [
  "en-IN",
  "en-GB",
  "en-US",
  "en-AU",
  "en-CA",
  "en-NG",
  "en-KE",
  "en-ZA",
  "en-SG",
];

export function SchoolProfileForm({ school }: { school: SchoolRow }) {
  const [state, formAction] = useActionState(
    updateSchoolProfileAction,
    initialFormState,
  );

  const errors = state.fieldErrors ?? {};
  const timezones = commonTimezones.includes(school.timezone)
    ? commonTimezones
    : [school.timezone, ...commonTimezones];

  return (
    <form action={formAction} className="space-y-6">
      <fieldset className="space-y-4">
        <legend className="text-sm font-medium text-foreground">
          Identity
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="name"
            label="School name"
            defaultValue={school.name}
            errors={errors.name}
            className="sm:col-span-2"
            required
          />
          <TextField
            name="short_name"
            label="Short name"
            placeholder="Northfield"
            defaultValue={school.short_name}
            errors={errors.short_name}
            hint="Shown in the sidebar and compact views."
          />
          <TextField
            name="website"
            label="Website"
            type="url"
            placeholder="https://school.edu"
            defaultValue={school.website}
            errors={errors.website}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-medium text-foreground">Contact</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="email"
            label="School email"
            type="email"
            defaultValue={school.email}
            errors={errors.email}
          />
          <TextField
            name="phone"
            label="Phone"
            type="tel"
            defaultValue={school.phone}
            errors={errors.phone}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-medium text-foreground">Address</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="address_line1"
            label="Address line 1"
            defaultValue={school.address_line1}
            errors={errors.address_line1}
            className="sm:col-span-2"
          />
          <TextField
            name="address_line2"
            label="Address line 2"
            defaultValue={school.address_line2}
            errors={errors.address_line2}
            className="sm:col-span-2"
          />
          <TextField
            name="city"
            label="City"
            defaultValue={school.city}
            errors={errors.city}
          />
          <TextField
            name="state"
            label="State or region"
            defaultValue={school.state}
            errors={errors.state}
          />
          <TextField
            name="postal_code"
            label="Postal code"
            defaultValue={school.postal_code}
            errors={errors.postal_code}
          />
          <TextField
            name="country"
            label="Country"
            defaultValue={school.country}
            errors={errors.country}
            required
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-medium text-foreground">
          Regional settings
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            name="timezone"
            label="Timezone"
            defaultValue={school.timezone}
            errors={errors.timezone}
            options={timezones.map((zone) => ({ value: zone, label: zone }))}
            required
          />
          <SelectField
            name="locale"
            label="Locale"
            defaultValue={school.locale}
            errors={errors.locale}
            options={locales.map((locale) => ({
              value: locale,
              label: locale,
            }))}
            required
          />
        </div>
      </fieldset>

      <FormMessage state={state} />

      <div className="flex justify-end">
        <SubmitButton>Save school profile</SubmitButton>
      </div>
    </form>
  );
}
