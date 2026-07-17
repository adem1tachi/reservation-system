"use client";

import { useActionState, useState } from "react";
import type { SlotAvailability } from "@/lib/availability";
import type { BookingFormState } from "./actions";

export function BookingForm({
  action,
  date,
  slots,
}: {
  action: (prevState: BookingFormState, formData: FormData) => Promise<BookingFormState>;
  date: string;
  slots: SlotAvailability[];
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const fieldError = (name: string) => state?.fieldErrors?.[name]?.[0];

  if (slots.length === 0) {
    return <p className="text-gray-600">No time slots are configured for this date.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slotStartTime" value={selectedSlot ?? ""} />

      <div>
        <p className="mb-2 text-sm font-medium">Available times</p>
        <div className="flex flex-wrap gap-2">
          {slots.map((slot) => (
            <button
              key={slot.startTime}
              type="button"
              disabled={!slot.available}
              onClick={() => setSelectedSlot(slot.startTime)}
              aria-pressed={selectedSlot === slot.startTime}
              className={
                "rounded border px-3 py-2 text-sm " +
                (!slot.available
                  ? "cursor-not-allowed border-gray-200 text-gray-400 line-through"
                  : selectedSlot === slot.startTime
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-300 hover:border-gray-500")
              }
            >
              {slot.startTime}
            </button>
          ))}
        </div>
        {fieldError("slotStartTime") && <p className="mt-1 text-xs text-red-600">{fieldError("slotStartTime")}</p>}
      </div>

      <Field label="Full name" error={fieldError("studentName")}>
        <input name="studentName" required className="input" />
      </Field>
      <Field label="Student ID" error={fieldError("studentId")}>
        <input name="studentId" required className="input" />
      </Field>
      <Field label="Phone number" error={fieldError("phone")}>
        <input name="phone" type="tel" required className="input" />
      </Field>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending || !selectedSlot}
        className="rounded bg-gray-900 px-4 py-2 text-white disabled:opacity-50"
      >
        {pending ? "Booking..." : "Confirm booking"}
      </button>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
