import "server-only";

import type { SessionOptions } from "iron-session";

export type SessionData = {
  adminId?: string;
  username?: string;
};

/**
 * A function, not a static const: reading process.env.SESSION_SECRET must
 * happen at request time, not at module-evaluation time. Next.js evaluates
 * this module during `next build`'s page-data collection (for any page that
 * transitively imports it), and a Docker build has no runtime secrets
 * available yet — those are injected into the container at `docker run`
 * time. Validating eagerly at import time broke the production build.
 */
export function getSessionOptions(): SessionOptions {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET must be set to a random string of at least 32 characters (e.g. `openssl rand -base64 32`).",
    );
  }

  return {
    cookieName: "reservation_admin_session",
    password: secret,
    ttl: 60 * 60 * 12, // 12 hours
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  };
}
