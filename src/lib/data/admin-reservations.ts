import "server-only";

import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import { toDateOnlyUtc, parseLocalDate, getEffectiveStatus, type ReservationLikeStatus } from "@/lib/slots";

export type ReservationFilters = {
  serviceId?: string;
  date?: string; // YYYY-MM-DD
  search?: string;
};

export async function listReservations(filters: ReservationFilters) {
  await verifySession();

  const where: Record<string, unknown> = {};
  if (filters.serviceId) where.bookingServiceId = filters.serviceId;
  if (filters.date) where.reservationDate = toDateOnlyUtc(parseLocalDate(filters.date));
  if (filters.search) {
    const q = filters.search.trim();
    if (q) {
      where.OR = [
        { studentName: { contains: q, mode: "insensitive" } },
        { studentId: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
      ];
    }
  }

  const reservations = await db.reservation.findMany({
    where,
    include: { bookingService: true },
    orderBy: [{ reservationDate: "desc" }, { slotStartTime: "desc" }],
  });

  return reservations.map((r) => ({ ...r, effectiveStatus: getEffectiveStatus(r) }));
}

async function writeAuditLog(adminId: string, action: string, reservationId: string, metadata?: object) {
  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: adminId,
      action,
      entityType: "Reservation",
      entityId: reservationId,
      metadata: metadata ?? {},
    },
  });
}

/** Applies a status transition only if the reservation's *effective* status
 * (lazy-expiry-aware) is currently in one of `from`; throws otherwise — e.g.
 * double-clicking Approve on an already-decided reservation, two admins
 * acting on the same one concurrently, or approving a PENDING request whose
 * slot has already passed but the sweep hasn't run yet. */
async function applyTransition(id: string, from: ReservationLikeStatus[], data: Record<string, unknown>) {
  const reservation = await db.reservation.findUnique({ where: { id } });
  if (!reservation || !from.includes(getEffectiveStatus(reservation))) {
    throw new Error("Reservation is not in a state that allows this action.");
  }
  await db.reservation.update({ where: { id }, data });
}

export async function approveReservation(id: string) {
  const { adminId } = await verifySession();
  await applyTransition(id, ["PENDING"], {
    status: "CONFIRMED",
    decidedAt: new Date(),
    decidedById: adminId,
  });
  await writeAuditLog(adminId, "APPROVE", id);
}

export async function rejectReservation(id: string) {
  const { adminId } = await verifySession();
  await applyTransition(id, ["PENDING"], {
    status: "REJECTED",
    decidedAt: new Date(),
    decidedById: adminId,
  });
  await writeAuditLog(adminId, "REJECT", id);
}

export async function cancelReservation(id: string, reason?: string) {
  const { adminId } = await verifySession();
  await applyTransition(id, ["PENDING", "CONFIRMED"], {
    status: "CANCELLED",
    cancelledAt: new Date(),
    cancelReason: reason ?? null,
  });
  await writeAuditLog(adminId, "CANCEL", id, reason ? { reason } : undefined);
}
