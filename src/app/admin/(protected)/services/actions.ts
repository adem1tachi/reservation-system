"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createBookingService,
  updateBookingService,
  setBookingServiceActive,
} from "@/lib/data/booking-services";
import { BookingServiceSchema } from "@/lib/validation/booking-service";

export type ServiceFormState = { error?: string; fieldErrors?: Record<string, string[]> } | undefined;

function parseForm(formData: FormData) {
  return BookingServiceSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    daysOfWeek: formData.getAll("daysOfWeek"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
    slotDurationMinutes: formData.get("slotDurationMinutes"),
    bookingMode: formData.get("bookingMode"),
    maxBookingsPerStudent: formData.get("maxBookingsPerStudent"),
    limitPeriodType: formData.get("limitPeriodType"),
    minAdvanceHours: formData.get("minAdvanceHours"),
    maxAdvanceDays: formData.get("maxAdvanceDays"),
  });
}

export async function createServiceAction(
  _prevState: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: "Check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  await createBookingService(parsed.data);
  revalidatePath("/admin/services");
  redirect("/admin/services");
}

export async function updateServiceAction(
  id: string,
  _prevState: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const parsed = parseForm(formData);
  if (!parsed.success) {
    return { error: "Check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  await updateBookingService(id, parsed.data);
  revalidatePath("/admin/services");
  redirect("/admin/services");
}

export async function toggleServiceActiveAction(id: string, isActive: boolean) {
  await setBookingServiceActive(id, isActive);
  revalidatePath("/admin/services");
}
