"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getRecentBookings, type RecentBooking } from "@/lib/recent-bookings";

export function RecentBookingsWidget() {
  const [bookings, setBookings] = useState<RecentBooking[] | null>(null);

  useEffect(() => {
    setBookings(getRecentBookings());
  }, []);

  if (!bookings || bookings.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 rounded border border-gray-200 p-4">
      <h2 className="text-sm font-medium text-gray-500">Your recent bookings on this device</h2>
      <ul className="flex flex-col gap-1">
        {bookings.map((b) => (
          <li key={b.lookupToken}>
            <Link href={`/receipt/${b.lookupToken}`} className="text-sm underline">
              {b.serviceName} &middot; {b.date} {b.slotStartTime}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
