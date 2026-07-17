-- Table used by rate-limiter-flexible's RateLimiterPostgres (src/lib/rate-limit.ts).
-- Not modeled in schema.prisma since it's library-owned infrastructure, not
-- application data — created here (rather than at runtime) so it always
-- exists before the app starts, avoiding a startup race with the library's
-- own async auto-create path.
CREATE TABLE IF NOT EXISTS "rate_limits" (
  key varchar(255) PRIMARY KEY,
  points integer NOT NULL DEFAULT 0,
  expire bigint
);
