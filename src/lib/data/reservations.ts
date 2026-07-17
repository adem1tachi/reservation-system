import "server-only";

import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import {
  combineDateAndTime,
  generateCandidateSlots,
  getEffectiveStatus,
  getPeriodRange,
  isDateInBookingWindow,
  parseLocalDate,
  toDateOnlyUtc,
} from "@/lib/slots";

export type CreateReservationInput = {
  bookingServiceId: string;
  studentName: string;
  studentId: string;
  phone: string;
  date: string;
  slotStartTime: string;
};

export type CreateReservationResult =
  | { ok: true; reservationId: string; lookupToken: string; status: "PENDING" | "CONFIRMED" }
  | { ok: false; error: string };

class BookingLimitError extends Error {}

/**
 * The safety-critical write path. Never trusts client-submitted slot data —
 * every rule (active service, day/advance window, real candidate slot,
 * per-student limit) is re-checked here even though the UI already filters
 * on the read side. Concurrency safety comes from two mechanisms working
 * together inside one transaction:
 *  - a Postgres advisory lock keyed on (service, student) serializes a
 *    student's own concurrent double-submits around the limit-count check
 *  - the partial unique index on (service, date, slot) is the actual guard
 *    against two different students racing for the same slot; a violation
 *    surfaces here as a Prisma P2002 error.
 */
export async function createReservation(input: CreateReservationInput): Promise<CreateReservationResult> {
  const service = await db.bookingService.findUnique({ where: { id: input.bookingServiceId } });
  if (!service || !service.isActive) {
    return { ok: false, error: "This booking service is not available." };
  }

  const date = parseLocalDate(input.date);
  const now = new Date();

  if (!isDateInBookingWindow(service, date, now)) {
    return { ok: false, error: "That date is not available for booking." };
  }

  const candidate = generateCandidateSlots(service).find((s) => s.startTime === input.slotStartTime);
  if (!candidate) {
    return { ok: false, error: "That time slot does not exist." };
  }

  const slotDateTime = combineDateAndTime(date, candidate.startTime);
  const minAdvanceMs = service.minAdvanceHours * 60 * 60 * 1000;
  if (slotDateTime.getTime() - now.getTime() < minAdvanceMs) {
    return { ok: false, error: "That slot is too soon to book." };
  }

  const status = service.bookingMode === "INSTANT" ? "CONFIRMED" : "PENDING";

  try {
    const reservation = await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${service.id} || ${input.studentId}))`;

      const { start, end } = getPeriodRange(service.limitPeriodType, date);
      const activeCount = await tx.reservation.count({
        where: {
          bookingServiceId: service.id,
          studentId: input.studentId,
          status: { in: ["PENDING", "CONFIRMED"] },
          reservationDate: { gte: toDateOnlyUtc(start), lt: toDateOnlyUtc(end) },
        },
      });

      if (activeCount >= service.maxBookingsPerStudent) {
        throw new BookingLimitError();
      }

      return tx.reservation.create({
        data: {
          bookingServiceId: service.id,
          studentName: input.studentName,
          studentId: input.studentId,
          phone: input.phone,
          reservationDate: toDateOnlyUtc(date),
          slotStartTime: candidate.startTime,
          slotEndTime: candidate.endTime,
          status,
        },
      });
    });

    return {
      ok: true,
      reservationId: reservation.id,
      lookupToken: reservation.lookupToken,
      status: reservation.status as "PENDING" | "CONFIRMED",
    };
  } catch (err) {
    if (err instanceof BookingLimitError) {
      return {
        ok: false,
        error: `You've reached the maximum of ${service.maxBookingsPerStudent} booking(s) allowed for this service.`,
      };
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "That slot was just booked by someone else. Pick another." };
    }
    throw err;
  }
}

export async function getReservationByLookupToken(lookupToken: string) {
  const reservation = await db.reservation.findUnique({
    where: { lookupToken },
    include: { bookingService: true },
  });
  if (!reservation) return null;
  return { ...reservation, effectiveStatus: getEffectiveStatus(reservation) };
}

/** Self-service search: both Student ID and phone must match, since neither
 * alone is treated as sufficiently private on its own. */
export async function findReservationsByStudent(studentId: string, phone: string) {
  const reservations = await db.reservation.findMany({
    where: { studentId: studentId.trim(), phone: phone.trim() },
    include: { bookingService: true },
    orderBy: [{ reservationDate: "desc" }, { slotStartTime: "desc" }],
  });
  return reservations.map((r) => ({ ...r, effectiveStatus: getEffectiveStatus(r) }));
}

export type CancelByTokenResult = { ok: true } | { ok: false; error: string };

/** Self-service cancellation: the lookupToken itself (an unguessable UUID) is
 * the capability that proves ownership — the same trust model as the
 * post-booking confirmation link and most password-reset-link designs. */
export async function cancelReservationByToken(lookupToken: string): Promise<CancelByTokenResult> {
  const reservation = await db.reservation.findUnique({ where: { lookupToken } });
  if (!reservation) {
    return { ok: false, error: "Reservation not found." };
  }

  const effective = getEffectiveStatus(reservation);
  if (effective !== "PENDING" && effective !== "CONFIRMED") {
    return { ok: false, error: "This reservation can no longer be cancelled." };
  }

  await db.$transaction([
    db.reservation.update({
      where: { id: reservation.id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    }),
    db.auditLog.create({
      data: {
        actorType: "STUDENT",
        actorId: null,
        action: "CANCEL",
        entityType: "Reservation",
        entityId: reservation.id,
        metadata: { studentId: reservation.studentId },
      },
    }),
  ]);

  return { ok: true };
}
