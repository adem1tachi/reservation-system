import { getReservationByLookupToken } from "@/lib/data/reservations";
import { generateReceiptPdf } from "@/lib/pdf";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const reservation = await getReservationByLookupToken(token);
  if (!reservation) {
    return new Response("Not found", { status: 404 });
  }

  const pdfBytes = await generateReceiptPdf(reservation);

  return new Response(new Uint8Array(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="reservation-${token.slice(0, 8)}.pdf"`,
    },
  });
}
