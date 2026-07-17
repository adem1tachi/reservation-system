/**
 * Same-device convenience layer only — not a source of truth. If the user
 * clears storage or switches devices, the /lookup page (Student ID + phone)
 * is the real recovery path.
 */

export type RecentBooking = {
  lookupToken: string;
  serviceName: string;
  date: string;
  slotStartTime: string;
  savedAt: string;
};

const KEY = "reservation_recent_bookings";
const MAX_ENTRIES = 20;

export function getRecentBookings(): RecentBooking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentBooking(entry: RecentBooking) {
  if (typeof window === "undefined") return;
  const existing = getRecentBookings().filter((b) => b.lookupToken !== entry.lookupToken);
  const updated = [entry, ...existing].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(updated));
  } catch {
    // localStorage unavailable (private browsing quota, etc.) — non-critical, ignore.
  }
}
