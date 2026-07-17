import "server-only";

import { db } from "@/lib/db";

export function listActiveBookingServices() {
  return db.bookingService.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
}

export function getActiveBookingServiceById(id: string) {
  return db.bookingService.findFirst({ where: { id, isActive: true } });
}
