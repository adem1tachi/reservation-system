import { z } from "zod";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export const BookingServiceSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    description: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((v) => (v ? v : undefined)),
    daysOfWeek: z
      .array(z.coerce.number().int().min(0).max(6))
      .min(1, "Select at least one day"),
    startTime: z.string().regex(timePattern, "Use HH:mm"),
    endTime: z.string().regex(timePattern, "Use HH:mm"),
    slotDurationMinutes: z.coerce.number().int().min(5).max(480),
    bookingMode: z.enum(["INSTANT", "APPROVAL"]),
    maxBookingsPerStudent: z.coerce.number().int().min(1).max(1000),
    limitPeriodType: z.enum(["CALENDAR_DAY", "CALENDAR_WEEK", "CALENDAR_MONTH"]),
    minAdvanceHours: z.coerce.number().int().min(0).max(24 * 90),
    maxAdvanceDays: z.coerce.number().int().min(1).max(365),
  })
  .refine((data) => data.startTime < data.endTime, {
    message: "Start time must be before end time",
    path: ["endTime"],
  });

export type BookingServiceInput = z.infer<typeof BookingServiceSchema>;
