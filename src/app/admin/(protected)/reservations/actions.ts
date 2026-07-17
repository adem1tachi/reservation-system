"use server";

import { revalidatePath } from "next/cache";
import { approveReservation, rejectReservation, cancelReservation } from "@/lib/data/admin-reservations";

export async function approveAction(id: string) {
  await approveReservation(id);
  revalidatePath("/admin/reservations");
}

export async function rejectAction(id: string) {
  await rejectReservation(id);
  revalidatePath("/admin/reservations");
}

export async function cancelAction(id: string, formData: FormData) {
  const reason = formData.get("reason");
  await cancelReservation(id, typeof reason === "string" && reason.trim() ? reason.trim() : undefined);
  revalidatePath("/admin/reservations");
}
