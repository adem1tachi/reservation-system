"use server";

import { redirect } from "next/navigation";
import { BookingRequestSchema } from "@/lib/validation/booking-request";
import { createReservation } from "@/lib/data/reservations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export type BookingFormState = { error?: string; fieldErrors?: Record<string, string[]> } | undefined;

export async function submitBooking(
  serviceId: string,
  _prevState: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const parsed = BookingRequestSchema.safeParse({
    studentName: formData.get("studentName"),
    studentId: formData.get("studentId"),
    phone: formData.get("phone"),
    date: formData.get("date"),
    slotStartTime: formData.get("slotStartTime"),
  });

  if (!parsed.success) {
    return { error: "Check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const ip = await getClientIp();
  const allowed = await checkRateLimit("booking", ip, 20, 60 * 60);
  if (!allowed) {
    return { error: "Too many booking attempts from this connection. Try again later." };
  }

  const result = await createReservation({ bookingServiceId: serviceId, ...parsed.data });

  if (!result.ok) {
    return { error: result.error };
  }

  redirect(`/receipt/${result.lookupToken}`);
}
