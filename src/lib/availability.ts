import "server-only";

import { db } from "@/lib/db";
import {
  combineDateAndTime,
  generateCandidateSlots,
  isDateInBookingWindow,
  parseLocalDate,
  toDateOnlyUtc,
} from "@/lib/slots";

export type SlotAvailability = {
  startTime: string;
  endTime: string;
  available: boolean;
};

export type BookingServiceRules = {
  id: string;
  isActive: boolean;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  minAdvanceHours: number;
  maxAdvanceDays: number;
};

/**
 * Computes availability for one service on one date. Slots are generated on
 * the fly from the service's rules (never materialized), then annotated with
 * whether each is still bookable (not already reserved, and far enough in the
 * future per minAdvanceHours). Returns `[]` when the date itself is outside
 * the service's allowed days/window.
 */
export async function getDayAvailability(
  service: BookingServiceRules,
  dateStr: string,
  now: Date = new Date(),
): Promise<SlotAvailability[]> {
  if (!service.isActive) return [];

  const date = parseLocalDate(dateStr);
  if (!isDateInBookingWindow(service, date, now)) return [];

  const candidates = generateCandidateSlots(service);

  const reservations = await db.reservation.findMany({
    where: {
      bookingServiceId: service.id,
      reservationDate: toDateOnlyUtc(date),
      status: { in: ["PENDING", "CONFIRMED"] },
    },
    select: { slotStartTime: true },
  });
  const takenSlots = new Set(reservations.map((r) => r.slotStartTime));

  const minAdvanceMs = service.minAdvanceHours * 60 * 60 * 1000;

  return candidates.map((slot) => {
    const slotDateTime = combineDateAndTime(date, slot.startTime);
    const meetsAdvanceNotice = slotDateTime.getTime() - now.getTime() >= minAdvanceMs;
    const isTaken = takenSlots.has(slot.startTime);
    return {
      startTime: slot.startTime,
      endTime: slot.endTime,
      available: meetsAdvanceNotice && !isTaken,
    };
  });
}
