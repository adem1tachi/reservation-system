"use server";

import { z } from "zod";
import { findReservationsByStudent } from "@/lib/data/reservations";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const LookupSchema = z.object({
  studentId: z.string().trim().min(1, "Enter your Student ID"),
  phone: z.string().trim().min(1, "Enter your phone number"),
});

export type LookupResult = {
  lookupToken: string;
  serviceName: string;
  date: string;
  slotStartTime: string;
  slotEndTime: string;
  effectiveStatus: string;
};

export type LookupState = { error?: string; results?: LookupResult[] } | undefined;

export async function lookupAction(_prevState: LookupState, formData: FormData): Promise<LookupState> {
  const parsed = LookupSchema.safeParse({
    studentId: formData.get("studentId"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return { error: "Enter your Student ID and phone number." };
  }

  const ip = await getClientIp();
  const allowedByIp = await checkRateLimit("lookup-ip", ip, 20, 60 * 60);
  if (!allowedByIp) {
    return { error: "Too many lookup attempts from this connection. Try again later." };
  }

  // Second, independent limit keyed on the studentId itself: studentId and
  // phone are both semi-guessable (see cancelReservationByToken's doc comment
  // on this trust model), so an attacker who already knows one target's
  // studentId shouldn't be able to brute-force the matching phone number just
  // by spreading guesses across IPs.
  const allowedByStudent = await checkRateLimit("lookup-student", parsed.data.studentId, 20, 60 * 60);
  if (!allowedByStudent) {
    return { error: "Too many lookup attempts for this Student ID. Try again later." };
  }

  const reservations = await findReservationsByStudent(parsed.data.studentId, parsed.data.phone);

  return {
    results: reservations.map((r) => ({
      lookupToken: r.lookupToken,
      serviceName: r.bookingService.name,
      date: r.reservationDate.toISOString().slice(0, 10),
      slotStartTime: r.slotStartTime,
      slotEndTime: r.slotEndTime,
      effectiveStatus: r.effectiveStatus,
    })),
  };
}
