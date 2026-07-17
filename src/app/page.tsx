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
    <main className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-12">
      <div>
        <h1 className="text-3xl font-semibold">Book a resource</h1>
        <p className="mt-1 text-gray-600">Choose a resource below to see available times.</p>
      </div>

      {services.length === 0 ? (
        <p className="text-gray-600">No booking services are available right now.</p>
      ) : (
        <ul className="divide-y divide-gray-200 border-t border-b border-gray-200">
          {services.map((service) => (
            <li key={service.id}>
              <Link
                href={`/book/${service.id}`}
                className="flex items-center justify-between gap-4 px-2 py-4 hover:bg-gray-50"
              >
                <span>
                  <span className="text-lg font-medium">{service.name}</span>
                  {service.description && <p className="mt-1 text-sm text-gray-600">{service.description}</p>}
                </span>
                <span className="text-primary" aria-hidden>
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <RecentBookingsWidget />

      <Link href="/lookup" className="link text-sm">
        Already booked? Look up or cancel your reservation
      </Link>
    </main>
  );
}
