import "server-only";

import { Pool } from "pg";
import { RateLimiterPostgres, RateLimiterRes } from "rate-limiter-flexible";
import { headers } from "next/headers";

// Reuse a single pg Pool and limiter instances across hot-reloads in dev,
// same rationale as the Prisma client singleton in src/lib/db.ts.
const globalForRateLimit = globalThis as unknown as {
  rateLimitPool: Pool | undefined;
  rateLimiters: Map<string, RateLimiterPostgres> | undefined;
};

const pool = globalForRateLimit.rateLimitPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
const limiters = globalForRateLimit.rateLimiters ?? new Map<string, RateLimiterPostgres>();

if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.rateLimitPool = pool;
  globalForRateLimit.rateLimiters = limiters;
}

function getLimiter(keyPrefix: string, points: number, duration: number): RateLimiterPostgres {
  const cacheKey = `${keyPrefix}:${points}:${duration}`;
  let limiter = limiters.get(cacheKey);
  if (!limiter) {
    limiter = new RateLimiterPostgres({
      storeClient: pool,
      tableName: "rate_limits",
      // The table is created by a Prisma migration (prisma/migrations/20260715223000_add_rate_limits_table),
      // not at runtime — this avoids a startup race where a consume() call
      // right after server boot could lose to the library's own async
      // CREATE TABLE and throw "Table is not created yet".
      tableCreated: true,
      keyPrefix,
      points,
      duration,
    });
    limiters.set(cacheKey, limiter);
  }
  return limiter;
}

/** Returns true if the action is allowed, false if the caller has hit the limit. */
export async function checkRateLimit(
  keyPrefix: string,
  identifier: string,
  points: number,
  durationSeconds: number,
): Promise<boolean> {
  const limiter = getLimiter(keyPrefix, points, durationSeconds);
  try {
    await limiter.consume(identifier);
    return true;
  } catch (err) {
    // Only a genuine "limit exceeded" rejects with RateLimiterRes. Any other
    // error (e.g. a transient DB hiccup) should surface, not be silently
    // treated as "blocked" — that would fail closed on infrastructure noise.
    if (err instanceof RateLimiterRes) return false;
    throw err;
  }
}

/**
 * Best-effort client IP from proxy headers (set by Caddy in production).
 * Reads the *last* entry, not the first: Caddy is configured (Caddyfile) to
 * overwrite X-Forwarded-For with the real peer address, but even without
 * that config a single trusted reverse proxy always appends its view of the
 * client as the final hop — any earlier entries are attacker-supplied and
 * must not be trusted for rate-limiting identity.
 */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",");
    return parts[parts.length - 1]!.trim();
  }
  return h.get("x-real-ip") ?? "unknown";
}
