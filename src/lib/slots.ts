/**
 * Pure date/time slot math for booking availability. No DB access, no
 * `server-only` — kept separate from availability.ts so this logic can be
 * unit-tested directly with plain Node, and is trivially safe to reuse anywhere.
 */

/** Parses a "YYYY-MM-DD" string as a local calendar date (not UTC), avoiding
 * off-by-one shifts from `new Date(str)`'s UTC-midnight parsing. */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const d = date.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Converts a local-calendar Date (e.g. from parseLocalDate) into a
 * UTC-midnight Date representing the same calendar day. Required at every
 * Postgres `@db.Date` boundary (both writes and WHERE filters): node-postgres
 * serializes Date params using their UTC components, so a local-midnight
 * Date in any timezone ahead of UTC would otherwise be stored/queried as the
 * previous calendar day. Local-timezone arithmetic (weekday, "today",
 * period ranges) is unaffected and should keep using local Date methods —
 * only convert right before handing a date to Prisma.
 */
export function toDateOnlyUtc(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/** Inverse of toDateOnlyUtc: converts a UTC-midnight Date read back from a
 * `@db.Date` column into a local-calendar Date, safe to feed into the local
 * arithmetic helpers below (combineDateAndTime, formatLocalDate, weekday
 * checks). Must use UTC getters here, not local ones — the value is
 * UTC-anchored regardless of the server's timezone. */
export function fromDbDate(date: Date): Date {
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function combineDateAndTime(date: Date, time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const combined = new Date(date);
  combined.setHours(h, m, 0, 0);
  return combined;
}

export type ReservationLikeStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "EXPIRED";

/**
 * A PENDING reservation whose slot has already started is treated as EXPIRED
 * for display purposes even before the periodic sweep (src/lib/data/expire-reservations.ts)
 * has caught up to it — this is the "lazy expiry-on-read" layer so the UI is
 * never stale between sweeps. Every other status passes through unchanged.
 */
export function getEffectiveStatus(
  reservation: { status: ReservationLikeStatus; reservationDate: Date; slotStartTime: string },
  now: Date = new Date(),
): ReservationLikeStatus {
  if (reservation.status !== "PENDING") return reservation.status;
  const localDate = fromDbDate(reservation.reservationDate);
  const slotDateTime = combineDateAndTime(localDate, reservation.slotStartTime);
  return slotDateTime.getTime() < now.getTime() ? "EXPIRED" : "PENDING";
}

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60).toString().padStart(2, "0");
  const m = (mins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function generateCandidateSlots(service: {
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
}): { startTime: string; endTime: string }[] {
  const start = parseTimeToMinutes(service.startTime);
  const end = parseTimeToMinutes(service.endTime);
  const slots: { startTime: string; endTime: string }[] = [];
  for (let t = start; t + service.slotDurationMinutes <= end; t += service.slotDurationMinutes) {
    slots.push({ startTime: minutesToTime(t), endTime: minutesToTime(t + service.slotDurationMinutes) });
  }
  return slots;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Date-level check: is this calendar date even a candidate for this service,
 * ignoring per-slot advance-notice (handled separately, per slot). */
export function isDateInBookingWindow(
  service: { daysOfWeek: number[]; maxAdvanceDays: number },
  date: Date,
  now: Date = new Date(),
): boolean {
  if (!service.daysOfWeek.includes(date.getDay())) return false;

  const today = startOfDay(now);
  if (startOfDay(date) < today) return false;

  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + service.maxAdvanceDays);
  if (startOfDay(date) > maxDate) return false;

  return true;
}

export type LimitPeriodType = "CALENDAR_DAY" | "CALENDAR_WEEK" | "CALENDAR_MONTH";

/** Inclusive start / exclusive end of the period containing `date`, for
 * counting a student's existing bookings toward their per-resource limit. */
export function getPeriodRange(periodType: LimitPeriodType, date: Date): { start: Date; end: Date } {
  const day = startOfDay(date);

  if (periodType === "CALENDAR_DAY") {
    const end = new Date(day);
    end.setDate(end.getDate() + 1);
    return { start: day, end };
  }

  if (periodType === "CALENDAR_WEEK") {
    const start = new Date(day);
    start.setDate(start.getDate() - start.getDay()); // back to Sunday
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { start, end };
  }

  // CALENDAR_MONTH
  const start = new Date(day.getFullYear(), day.getMonth(), 1);
  const end = new Date(day.getFullYear(), day.getMonth() + 1, 1);
  return { start, end };
}

/** Enumerates the dates in [today, today+maxAdvanceDays] whose weekday is
 * allowed for the service — used to render date-picker choices. */
export function listUpcomingBookableDates(
  service: { daysOfWeek: number[]; maxAdvanceDays: number },
  now: Date = new Date(),
): Date[] {
  const today = startOfDay(now);
  const dates: Date[] = [];
  for (let i = 0; i <= service.maxAdvanceDays; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    if (service.daysOfWeek.includes(d.getDay())) dates.push(d);
  }
  return dates;
}
