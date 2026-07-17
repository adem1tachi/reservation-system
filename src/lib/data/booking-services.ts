import "server-only";

import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import type { BookingServiceInput } from "@/lib/validation/booking-service";

export async function listBookingServices() {
  await verifySession();
  return db.bookingService.findMany({ orderBy: { createdAt: "asc" } });
}

export async function getBookingServiceById(id: string) {
  await verifySession();
  return db.bookingService.findUnique({ where: { id } });
}

export async function createBookingService(input: BookingServiceInput) {
  await verifySession();
  return db.bookingService.create({ data: input });
}

export async function updateBookingService(id: string, input: BookingServiceInput) {
  await verifySession();
  return db.bookingService.update({ where: { id }, data: input });
}

export async function setBookingServiceActive(id: string, isActive: boolean) {
  await verifySession();
  return db.bookingService.update({ where: { id }, data: { isActive } });
}
