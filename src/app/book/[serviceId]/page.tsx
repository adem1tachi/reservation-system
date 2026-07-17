import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveBookingServiceById } from "@/lib/data/public-services";
import { getDayAvailability } from "@/lib/availability";
import { formatLocalDate, listUpcomingBookableDates } from "@/lib/slots";
import { BookingForm } from "./booking-form";
import { submitBooking } from "./actions";

export default async function BookServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { serviceId } = await params;
  const { date: dateParam } = await searchParams;

  const service = await getActiveBookingServiceById(serviceId);
  if (!service) notFound();

  const bookableDates = listUpcomingBookableDates(service);

  const selectedDateStr =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : formatLocalDate(bookableDates[0] ?? new Date());

  const slots = bookableDates.length > 0 ? await getDayAvailability(service, selectedDateStr) : [];

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
      <div>
        <Link href="/" className="text-sm underline">
          &larr; All resources
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">{service.name}</h1>
        {service.description && <p className="mt-1 text-gray-600">{service.description}</p>}
      </div>

      {bookableDates.length === 0 ? (
        <p className="text-gray-600">No upcoming dates are available for this service.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {bookableDates.map((d) => {
              const ds = formatLocalDate(d);
              const isSelected = ds === selectedDateStr;
              return (
                <Link
                  key={ds}
                  href={`/book/${serviceId}?date=${ds}`}
                  className={
                    "rounded border px-3 py-1.5 text-sm " +
                    (isSelected ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300")
                  }
                >
                  {ds}
                </Link>
              );
            })}
          </div>

          <BookingForm action={submitBooking.bind(null, serviceId)} date={selectedDateStr} slots={slots} />
        </>
      )}
    </main>
  );
}
