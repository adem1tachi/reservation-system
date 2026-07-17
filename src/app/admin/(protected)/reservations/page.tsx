import { listReservations } from "@/lib/data/admin-reservations";
import { listBookingServices } from "@/lib/data/booking-services";
import { StatusBadge } from "@/app/status-badge";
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
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Reservations</h1>

      <form className="flex flex-wrap items-end gap-3 border-b border-gray-200 pb-6" method="GET">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">Date</label>
          <input type="date" name="date" defaultValue={date ?? ""} className="input" />
        </div>
        <div className="flex flex-col gap-1.5">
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
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">Search name / ID / phone</label>
          <input type="text" name="q" defaultValue={q ?? ""} className="input" />
        </div>
        <button type="submit" className="btn-primary">
          Filter
        </button>
        {(date || serviceId || q) && (
          <a href="/admin/reservations" className="link text-sm">
            Clear
          </a>
        )}
      </form>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50 text-left text-gray-500">
            <th className="px-3 py-2.5 font-medium">Date</th>
            <th className="px-3 py-2.5 font-medium">Time</th>
            <th className="px-3 py-2.5 font-medium">Service</th>
            <th className="px-3 py-2.5 font-medium">Student</th>
            <th className="px-3 py-2.5 font-medium">Student ID</th>
            <th className="px-3 py-2.5 font-medium">Phone</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-3 py-2.5"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {reservations.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="px-3 py-3">{r.reservationDate.toISOString().slice(0, 10)}</td>
              <td className="px-3 py-3">
                {r.slotStartTime}-{r.slotEndTime}
              </td>
              <td className="px-3 py-3">{r.bookingService.name}</td>
              <td className="px-3 py-3">{r.studentName}</td>
              <td className="px-3 py-3">{r.studentId}</td>
              <td className="px-3 py-3">{r.phone}</td>
              <td className="px-3 py-3">
                <StatusBadge status={r.effectiveStatus} />
                {r.effectiveStatus !== r.status && (
                  <div className="mt-1 text-xs text-gray-400">(was {r.status})</div>
                )}
              </td>
              <td className="px-3 py-3">
                <div className="flex flex-col items-start gap-2">
                  {r.effectiveStatus === "PENDING" && (
                    <div className="flex gap-2">
                      <form action={approveAction.bind(null, r.id)}>
                        <button type="submit" className="btn-secondary">
                          Approve
                        </button>
                      </form>
                      <form action={rejectAction.bind(null, r.id)}>
                        <button type="submit" className="btn-danger">
                          Reject
                        </button>
                      </form>
                    </div>
                  )}
                  {(r.effectiveStatus === "PENDING" || r.effectiveStatus === "CONFIRMED") && (
                    <form action={cancelAction.bind(null, r.id)} className="flex items-center gap-2">
                      <input type="text" name="reason" placeholder="Reason (optional)" className="input w-36 py-1.5" />
                      <button type="submit" className="btn-danger">
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {reservations.length === 0 && <p className="text-gray-600">No reservations match these filters.</p>}
    </div>
  );
}
