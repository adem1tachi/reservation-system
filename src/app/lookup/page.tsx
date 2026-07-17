import Link from "next/link";
import { LookupForm } from "./lookup-form";

export default function LookupPage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12">
      <div>
        <Link href="/" className="text-sm underline">
          &larr; All resources
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Find your booking</h1>
        <p className="mt-1 text-gray-600">
          Enter the Student ID and phone number you booked with to view or cancel a reservation.
        </p>
      </div>
      <LookupForm />
    </main>
  );
}
