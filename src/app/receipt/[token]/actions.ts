"use server";

import { redirect } from "next/navigation";
import { cancelReservationByToken } from "@/lib/data/reservations";

export async function cancelAction(token: string) {
  await cancelReservationByToken(token);
  redirect(`/receipt/${token}`);
}
