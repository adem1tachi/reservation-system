import { listReservations } from "@/lib/data/admin-reservations";
import { listBookingServices } from "@/lib/data/booking-services";
import { approveAction, rejectAction, cancelAction } from "./actions";

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; serviceId?: string; q?: string }>;
}) {
  const { date, serviceId, q } = await searchParams;
  const [reservations, services] = await Promise.all([
    listReservations({ date, serviceId, search: q }),
    listBookingServices(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Reservations</h1>

      <form className="flex flex-wrap items-end gap-3" method="GET">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Date</label>
          <input type="date" name="date" defaultValue={date ?? ""} className="input" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Service</label>
          <select name="serviceId" defaultValue={serviceId ?? ""} className="input">
            <option value="">All services</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {!s.isActive && " (inactive)"}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Search name / ID / phone</label>
          <input type="text" name="q" defaultValue={q ?? ""} className="input" />
        </div>
        <button type="submit" className="rounded bg-gray-900 px-4 py-2 text-sm text-white">
          Filter
        </button>
        {(date || serviceId || q) && (
          <a href="/admin/reservations" className="text-sm underline">
            Clear
          </a>
        )}
      </form>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="py-2">Date</th>
            <th className="py-2">Time</th>
            <th className="py-2">Service</th>
            <th className="py-2">Student</th>
            <th className="py-2">Student ID</th>
            <th className="py-2">Phone</th>
            <th className="py-2">Status</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {reservations.map((r) => (
            <tr key={r.id} className="border-b align-top">
              <td className="py-2">{r.reservationDate.toISOString().slice(0, 10)}</td>
              <td className="py-2">
                {r.slotStartTime}-{r.slotEndTime}
              </td>
              <td className="py-2">{r.bookingService.name}</td>
              <td className="py-2">{r.studentName}</td>
              <td className="py-2">{r.studentId}</td>
              <td className="py-2">{r.phone}</td>
              <td className="py-2">
                {r.effectiveStatus}
                {r.effectiveStatus !== r.status && (
                  <span className="ml-1 text-xs text-gray-400">(was {r.status})</span>
                )}
              </td>
              <td className="flex flex-col gap-2 py-2">
                {r.effectiveStatus === "PENDING" && (
                  <div className="flex gap-3">
                    <form action={approveAction.bind(null, r.id)}>
                      <button type="submit" className="underline">
                        Approve
                      </button>
                    </form>
                    <form action={rejectAction.bind(null, r.id)}>
                      <button type="submit" className="underline">
                        Reject
                      </button>
                    </form>
                  </div>
                )}
                {(r.effectiveStatus === "PENDING" || r.effectiveStatus === "CONFIRMED") && (
                  <form action={cancelAction.bind(null, r.id)} className="flex items-center gap-2">
                    <input
                      type="text"
                      name="reason"
                      placeholder="Reason (optional)"
                      className="input w-40 py-1"
                    />
                    <button type="submit" className="underline">
                      Cancel
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {reservations.length === 0 && <p className="text-gray-600">No reservations match these filters.</p>}
    </div>
  );
}
