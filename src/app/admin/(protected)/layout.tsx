import { verifySession } from "@/lib/dal";
import { logout } from "../login/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await verifySession();

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <nav className="flex gap-4 text-sm font-medium">
          <a href="/admin">Dashboard</a>
          <a href="/admin/services">Services</a>
          <a href="/admin/reservations">Reservations</a>
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600">{session.username}</span>
          <form action={logout}>
            <button type="submit" className="underline">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
