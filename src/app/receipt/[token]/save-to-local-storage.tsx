"use client";

import { useEffect } from "react";
import { saveRecentBooking } from "@/lib/recent-bookings";

export function SaveToLocalStorage({
  entry,
}: {
  entry: { lookupToken: string; serviceName: string; date: string; slotStartTime: string };
}) {
  useEffect(() => {
    saveRecentBooking({ ...entry, savedAt: new Date().toISOString() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.lookupToken]);

  return null;
}
