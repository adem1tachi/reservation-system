import Image from "next/image";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-gray-200 px-6 py-4">
      <Link href="/" className="inline-flex items-center gap-3">
        <Image src="/ensea-logo.svg" alt="ENSEA" width={120} height={80} className="h-10 w-auto" priority />
        <span className="text-base font-semibold text-foreground">Reservations</span>
      </Link>
    </header>
  );
}
