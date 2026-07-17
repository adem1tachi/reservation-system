import Link from "next/link";
import { listActiveBookingServices } from "@/lib/data/public-services";
import { RecentBookingsWidget } from "./recent-bookings-widget";

// Admins can add/deactivate services at any time — always read fresh from
// the DB rather than a build-time static snapshot. This also avoids Next
// trying to prerender this page (and hit the database) during `next build`,
// which fails in Docker where no DATABASE_URL/network is available at build time.
export const dynamic = "force-dynamic";

export default async function Home() {
  const services = await listActiveBookingServices();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl font-semibold">Book a resource</h1>

      {services.length === 0 ? (
        <p className="text-gray-600">No booking services are available right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {services.map((service) => (
            <li key={service.id} className="rounded border border-gray-200 p-4">
              <Link href={`/book/${service.id}`} className="text-lg font-medium underline">
                {service.name}
              </Link>
              {service.description && <p className="mt-1 text-sm text-gray-600">{service.description}</p>}
            </li>
          ))}
        </ul>
      )}

      <RecentBookingsWidget />

      <Link href="/lookup" className="text-sm underline">
        Already booked? Look up or cancel your reservation
      </Link>
    </main>
  );
}
