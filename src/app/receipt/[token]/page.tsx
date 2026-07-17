import Link from "next/link";
import { notFound } from "next/navigation";
import { getReservationByLookupToken } from "@/lib/data/reservations";
import { SaveToLocalStorage } from "./save-to-local-storage";
import { cancelAction } from "./actions";

const STATUS_NOTE: Record<string, string> = {
  PENDING: "This request is pending admin approval.",
  CONFIRMED: "This reservation is confirmed.",
  REJECTED: "This request was rejected by the admin.",
  CANCELLED: "This reservation has been cancelled.",
  EXPIRED: "This request expired before it was reviewed.",
};

export default async function ReceiptPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const reservation = await getReservationByLookupToken(token);
  if (!reservation) notFound();

  const canCancel = reservation.effectiveStatus === "PENDING" || reservation.effectiveStatus === "CONFIRMED";
  const dateStr = reservation.reservationDate.toISOString().slice(0, 10);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-12">
      <SaveToLocalStorage
        entry={{
          lookupToken: token,
          serviceName: reservation.bookingService.name,
          date: dateStr,
          slotStartTime: reservation.slotStartTime,
        }}
      />

      <h1 className="text-2xl font-semibold">Booking receipt</h1>
      <p className="text-gray-600">{STATUS_NOTE[reservation.effectiveStatus]}</p>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded border border-gray-200 p-4 text-sm">
        <dt className="text-gray-500">Resource</dt>
        <dd>{reservation.bookingService.name}</dd>
        <dt className="text-gray-500">Date</dt>
        <dd>{dateStr}</dd>
        <dt className="text-gray-500">Time</dt>
        <dd>
          {reservation.slotStartTime} - {reservation.slotEndTime}
        </dd>
        <dt className="text-gray-500">Name</dt>
        <dd>{reservation.studentName}</dd>
        <dt className="text-gray-500">Student ID</dt>
        <dd>{reservation.studentId}</dd>
        <dt className="text-gray-500">Status</dt>
        <dd>{reservation.effectiveStatus}</dd>
      </dl>

      <div className="flex flex-wrap items-center gap-4">
        <a href={`/receipt/${token}/pdf`} className="rounded bg-gray-900 px-4 py-2 text-sm text-white">
          Download PDF receipt
        </a>
        {canCancel && (
          <form action={cancelAction.bind(null, token)}>
            <button type="submit" className="rounded border border-red-600 px-4 py-2 text-sm text-red-600">
              Cancel reservation
            </button>
          </form>
        )}
      </div>

      <Link href="/" className="text-sm underline">
        Back to resources
      </Link>
    </main>
  );
}
