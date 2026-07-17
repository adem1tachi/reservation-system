import { z } from "zod";

export const BookingRequestSchema = z.object({
  studentName: z.string().trim().min(1, "Full name is required").max(150),
  studentId: z.string().trim().min(1, "Student ID is required").max(50),
  phone: z.string().trim().min(5, "Enter a valid phone number").max(30),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  slotStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid time"),
});

export type BookingRequestInput = z.infer<typeof BookingRequestSchema>;
