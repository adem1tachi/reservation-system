import "server-only";

import { db } from "@/lib/db";
import { getEffectiveStatus } from "@/lib/slots";

/**
 * The system-side half of auto-expiry: physically flips overdue PENDING
 * reservations to EXPIRED and records an audit entry, so history reflects
 * a real status rather than relying solely on the read-time lazy check
 * (getEffectiveStatus) forever. Scans all PENDING rows — fine at this
 * application's scale (single institution); would want a narrower SQL
 * predicate if the PENDING set ever grew large.
 */
export async function expireOverdueReservations(now: Date = new Date()): Promise<number> {
  const pending = await db.reservation.findMany({
    where: { status: "PENDING" },
    select: { id: true, reservationDate: true, slotStartTime: true },
  });

  const overdueIds = pending
    .filter((r) => getEffectiveStatus({ ...r, status: "PENDING" }, now) === "EXPIRED")
    .map((r) => r.id);

  if (overdueIds.length === 0) return 0;

  await db.$transaction([
    db.reservation.updateMany({
      where: { id: { in: overdueIds } },
      data: { status: "EXPIRED" },
    }),
    db.auditLog.createMany({
      data: overdueIds.map((id) => ({
        actorType: "SYSTEM" as const,
        action: "AUTO_EXPIRE",
        entityType: "Reservation",
        entityId: id,
        metadata: {},
      })),
    }),
  ]);

  return overdueIds.length;
}
