import { verifySession } from "@/lib/dal";
import { logout } from "../login/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await verifySession();

  return (
    <div className="flex-1">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 px-6 py-3">
        <nav className="flex gap-1 text-sm font-medium">
          <a href="/admin" className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            Dashboard
          </a>
          <a href="/admin/services" className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            Services
          </a>
          <a href="/admin/reservations" className="rounded-md px-3 py-1.5 hover:bg-gray-100">
            Reservations
          </a>
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600">{session.username}</span>
          <form action={logout}>
            <button type="submit" className="btn-secondary">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">{children}</main>
    </div>
  );
}
