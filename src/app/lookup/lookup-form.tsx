"use client";

import { useActionState } from "react";
import Link from "next/link";
import { lookupAction } from "./actions";

export function LookupForm() {
  const [state, formAction, pending] = useActionState(lookupAction, undefined);

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="studentId" className="text-sm font-medium">
            Student ID
          </label>
          <input id="studentId" name="studentId" required className="input" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="text-sm font-medium">
            Phone number
          </label>
          <input id="phone" name="phone" type="tel" required className="input" />
        </div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Searching..." : "Find my bookings"}
        </button>
      </form>

      {state?.results && (
        <div className="flex flex-col border-t border-gray-200">
          <h2 className="mt-4 text-sm font-medium text-gray-500">
            {state.results.length === 0 ? "No bookings found." : `${state.results.length} booking(s) found`}
          </h2>
          <ul className="divide-y divide-gray-200">
            {state.results.map((r) => (
              <li key={r.lookupToken}>
                <Link href={`/receipt/${r.lookupToken}`} className="block py-3 text-sm hover:bg-gray-50">
                  <div className="font-medium">{r.serviceName}</div>
                  <div className="text-gray-600">
                    {r.date} &middot; {r.slotStartTime}-{r.slotEndTime} &middot; {r.effectiveStatus}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
