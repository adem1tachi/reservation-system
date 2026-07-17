import Link from "next/link";
import { listBookingServices } from "@/lib/data/booking-services";
import { toggleServiceActiveAction } from "./actions";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ServicesPage() {
  const services = await listBookingServices();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Booking services</h1>
        <Link href="/admin/services/new" className="rounded bg-gray-900 px-4 py-2 text-sm text-white">
          New service
        </Link>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="py-2">Name</th>
            <th className="py-2">Days</th>
            <th className="py-2">Hours</th>
            <th className="py-2">Slot</th>
            <th className="py-2">Mode</th>
            <th className="py-2">Limit</th>
            <th className="py-2">Status</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {services.map((s) => (
            <tr key={s.id} className="border-b">
              <td className="py-2">{s.name}</td>
              <td className="py-2">{s.daysOfWeek.map((d) => DAY_LABELS[d]).join(", ")}</td>
              <td className="py-2">
                {s.startTime}-{s.endTime}
              </td>
              <td className="py-2">{s.slotDurationMinutes}m</td>
              <td className="py-2">{s.bookingMode === "INSTANT" ? "Instant" : "Approval"}</td>
              <td className="py-2">
                {s.maxBookingsPerStudent}/{s.limitPeriodType.replace("CALENDAR_", "").toLowerCase()}
              </td>
              <td className="py-2">{s.isActive ? "Active" : "Inactive"}</td>
              <td className="flex gap-3 py-2">
                <Link href={`/admin/services/${s.id}/edit`} className="underline">
                  Edit
                </Link>
                <form
                  action={async () => {
                    "use server";
                    await toggleServiceActiveAction(s.id, !s.isActive);
                  }}
                >
                  <button type="submit" className="underline">
                    {s.isActive ? "Deactivate" : "Activate"}
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
