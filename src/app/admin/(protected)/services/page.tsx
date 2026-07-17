import Link from "next/link";
import { listBookingServices } from "@/lib/data/booking-services";
import { StatusBadge } from "@/app/status-badge";
import { toggleServiceActiveAction } from "./actions";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ServicesPage() {
  const services = await listBookingServices();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Booking services</h1>
        <Link href="/admin/services/new" className="btn-primary">
          New service
        </Link>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50 text-left text-gray-500">
            <th className="px-3 py-2.5 font-medium">Name</th>
            <th className="px-3 py-2.5 font-medium">Days</th>
            <th className="px-3 py-2.5 font-medium">Hours</th>
            <th className="px-3 py-2.5 font-medium">Slot</th>
            <th className="px-3 py-2.5 font-medium">Mode</th>
            <th className="px-3 py-2.5 font-medium">Limit</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-3 py-2.5"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {services.map((s) => (
            <tr key={s.id}>
              <td className="px-3 py-3 font-medium">{s.name}</td>
              <td className="px-3 py-3">{s.daysOfWeek.map((d) => DAY_LABELS[d]).join(", ")}</td>
              <td className="px-3 py-3">
                {s.startTime}-{s.endTime}
              </td>
              <td className="px-3 py-3">{s.slotDurationMinutes}m</td>
              <td className="px-3 py-3">{s.bookingMode === "INSTANT" ? "Instant" : "Approval"}</td>
              <td className="px-3 py-3">
                {s.maxBookingsPerStudent}/{s.limitPeriodType.replace("CALENDAR_", "").toLowerCase()}
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={s.isActive ? "ACTIVE" : "INACTIVE"} label={s.isActive ? "Active" : "Inactive"} />
              </td>
              <td className="px-3 py-3">
                <div className="flex gap-2">
                  <Link href={`/admin/services/${s.id}/edit`} className="btn-secondary">
                    Edit
                  </Link>
                  <form
                    action={async () => {
                      "use server";
                      await toggleServiceActiveAction(s.id, !s.isActive);
                    }}
                  >
                    <button type="submit" className="btn-secondary">
                      {s.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
