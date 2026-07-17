import "server-only";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type ReceiptData = {
  bookingService: { name: string };
  studentName: string;
  studentId: string;
  reservationDate: Date;
  slotStartTime: string;
  slotEndTime: string;
  effectiveStatus: string;
  lookupToken: string;
};

export async function generateReceiptPdf(reservation: ReceiptData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 500]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const gray = rgb(0.35, 0.35, 0.35);

  page.drawText("Booking Receipt", { x: 40, y: 450, size: 18, font: bold });

  let y = 405;
  const row = (label: string, value: string) => {
    page.drawText(label, { x: 40, y, size: 10, font: bold, color: gray });
    page.drawText(value, { x: 160, y, size: 11, font });
    y -= 26;
  };

  row("Resource:", reservation.bookingService.name);
  row("Date:", reservation.reservationDate.toISOString().slice(0, 10));
  row("Time:", `${reservation.slotStartTime} - ${reservation.slotEndTime}`);
  row("Name:", reservation.studentName);
  row("Student ID:", reservation.studentId);
  row("Status:", reservation.effectiveStatus);
  row("Reference:", reservation.lookupToken);

  return doc.save();
}
