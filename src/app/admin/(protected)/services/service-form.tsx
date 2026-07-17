"use client";

import { useActionState } from "react";
import type { ServiceFormState } from "./actions";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Defaults = {
  name?: string;
  description?: string | null;
  daysOfWeek?: number[];
  startTime?: string;
  endTime?: string;
  slotDurationMinutes?: number;
  bookingMode?: string;
  maxBookingsPerStudent?: number;
  limitPeriodType?: string;
  minAdvanceHours?: number;
  maxAdvanceDays?: number;
};

export function ServiceForm({
  action,
  defaults,
  submitLabel,
}: {
  action: (prevState: ServiceFormState, formData: FormData) => Promise<ServiceFormState>;
  defaults?: Defaults;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const fieldError = (name: string) => state?.fieldErrors?.[name]?.[0];

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <Field label="Name" error={fieldError("name")}>
        <input name="name" defaultValue={defaults?.name} required className="input" />
      </Field>

      <Field label="Description (optional)" error={fieldError("description")}>
        <textarea name="description" defaultValue={defaults?.description ?? ""} className="input" rows={2} />
      </Field>

      <Field label="Available days" error={fieldError("daysOfWeek")}>
        <div className="flex flex-wrap gap-3">
          {DAYS.map((day, i) => (
            <label key={i} className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                name="daysOfWeek"
                value={i}
                defaultChecked={defaults?.daysOfWeek?.includes(i)}
              />
              {day}
            </label>
          ))}
        </div>
      </Field>

      <div className="flex gap-4">
        <Field label="Start time" error={fieldError("startTime")}>
          <input type="time" name="startTime" defaultValue={defaults?.startTime} required className="input" />
        </Field>
        <Field label="End time" error={fieldError("endTime")}>
          <input type="time" name="endTime" defaultValue={defaults?.endTime} required className="input" />
        </Field>
      </div>

      <Field label="Slot duration (minutes)" error={fieldError("slotDurationMinutes")}>
        <input
          type="number"
          name="slotDurationMinutes"
          defaultValue={defaults?.slotDurationMinutes ?? 30}
          min={5}
          max={480}
          required
          className="input"
        />
      </Field>

      <Field label="Booking mode" error={fieldError("bookingMode")}>
        <select name="bookingMode" defaultValue={defaults?.bookingMode ?? "INSTANT"} className="input">
          <option value="INSTANT">Instant confirmation</option>
          <option value="APPROVAL">Requires admin approval</option>
        </select>
      </Field>

      <div className="flex gap-4">
        <Field label="Max bookings per student" error={fieldError("maxBookingsPerStudent")}>
          <input
            type="number"
            name="maxBookingsPerStudent"
            defaultValue={defaults?.maxBookingsPerStudent ?? 1}
            min={1}
            required
            className="input"
          />
        </Field>
        <Field label="Per period" error={fieldError("limitPeriodType")}>
          <select name="limitPeriodType" defaultValue={defaults?.limitPeriodType ?? "CALENDAR_WEEK"} className="input">
            <option value="CALENDAR_DAY">Day</option>
            <option value="CALENDAR_WEEK">Week</option>
            <option value="CALENDAR_MONTH">Month</option>
          </select>
        </Field>
      </div>

      <div className="flex gap-4">
        <Field label="Minimum advance notice (hours)" error={fieldError("minAdvanceHours")}>
          <input
            type="number"
            name="minAdvanceHours"
            defaultValue={defaults?.minAdvanceHours ?? 0}
            min={0}
            required
            className="input"
          />
        </Field>
        <Field label="Max advance booking (days)" error={fieldError("maxAdvanceDays")}>
          <input
            type="number"
            name="maxAdvanceDays"
            defaultValue={defaults?.maxAdvanceDays ?? 14}
            min={1}
            required
            className="input"
          />
        </Field>
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button type="submit" disabled={pending} className="rounded bg-gray-900 px-4 py-2 text-white disabled:opacity-50">
        {pending ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-1">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
