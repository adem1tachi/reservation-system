import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import { getSessionOptions, type SessionData } from "@/lib/session";

/** Reads the session without redirecting. Use on pages that behave differently when logged in vs out (e.g. the login page itself). */
export const getSession = cache(async () => {
  return getIronSession<SessionData>(await cookies(), getSessionOptions());
});

/**
 * The actual authorization boundary for admin-only Server Actions and data access.
 * `proxy.ts` only does an optimistic cookie-presence check for UX; every mutation
 * and admin data read must call this independently (Next.js Data Access Layer pattern).
 */
export const verifySession = cache(async () => {
  const session = await getSession();
  if (!session.adminId) {
    redirect("/admin/login");
  }
  return { adminId: session.adminId, username: session.username! };
});
