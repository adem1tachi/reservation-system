# Reservation System

Internal booking management system for a single institution. Admins define bookable resources (rooms, equipment, sports facilities, etc.) with rules — hours, slot length, approval mode, per-student limits, advance-booking windows — and the system generates available time slots and enforces the rules automatically. Students book without creating an account, using only name, Student ID, and phone number.

## Local development

Prerequisites:

- Node.js 20+ and npm
- Docker + Docker Compose (for Postgres)
- The institution's logo at `public/ensea-logo.svg` — the header (`src/app/site-header.tsx`) references this exact path; swap in your own institution's logo under that filename (or update the path in `site-header.tsx` if you rename it)

```bash
cp .env.example .env        # fill in real values (SESSION_SECRET, DB password)
npm install                 # installs deps and generates the Prisma client
docker compose up -d db     # starts local Postgres on 127.0.0.1:5435
npx prisma migrate deploy   # apply migrations
npx prisma db seed          # creates one admin account + sample services (prints the password)
npm run dev
```

Visit `http://localhost:3000` for the public booking UI and `http://localhost:3000/admin/login` for the admin dashboard.

**Resetting the admin password:** `prisma/seed.ts` upserts the admin by username but only sets the password on *create* — re-running `npx prisma db seed` against an existing account prints a new password without actually saving it. To really reset it, delete the row first (`DELETE FROM "Admin" WHERE username = 'admin';` via `psql`) and then re-run the seed command so it goes through the create path.

**Turbopack stale-CSS cache:** if changes to `globals.css` or new Tailwind utility classes don't show up after a save (page still looks unstyled), stop the dev server and run `rm -rf .next` before restarting — Turbopack's dev cache can occasionally keep serving a stale CSS bundle.

## Architecture

- **Next.js 16 (App Router)** — one app serves both the public booking UI and the admin dashboard. Mutations are Server Actions (built-in Origin/Host CSRF protection); `src/proxy.ts` does an optimistic session-cookie check for `/admin/*`, but the real authorization boundary is `verifySession()` in `src/lib/dal.ts`, called independently by every admin Server Action and data read.
- **PostgreSQL 16 + Prisma 7** (driver adapter, `@prisma/adapter-pg`) — see `prisma/schema.prisma`. The no-double-booking guarantee is a partial unique index on `(bookingServiceId, reservationDate, slotStartTime) WHERE status IN ('PENDING','CONFIRMED')`, combined with a Postgres advisory lock (keyed on service+student) inside the booking transaction to serialize a student's own concurrent double-submits against their per-resource limit. See `src/lib/data/reservations.ts`.
- **iron-session** for the admin session cookie, **@node-rs/argon2** for password hashing.
- **node-cron**, registered in `src/instrumentation.ts`, sweeps every 5 minutes to auto-expire overdue `PENDING` reservations; all read paths also compute an "effective status" (`src/lib/slots.ts`) so the UI is never stale between sweeps.
- **rate-limiter-flexible** (Postgres-backed) rate-limits login, booking, and lookup actions.
- **pdf-lib** generates the plain-text PDF receipt; the browser also keeps a `localStorage` list of recent bookings as a same-device convenience (not a source of truth — Student ID + phone lookup at `/lookup` is the real recovery path).

## Deployment (VPS)

Prerequisites: a VPS with Docker + Docker Compose, and a domain's DNS A record pointed at the VPS IP (Caddy needs this to provision a TLS certificate automatically).

```bash
git clone <repo-url> && cd reservation-system
cp .env.example .env
# Edit .env: set POSTGRES_PASSWORD, SESSION_SECRET (openssl rand -base64 32),
# TZ (the institution's local timezone, e.g. Africa/Cairo), and DOMAIN.

docker compose up -d --build
```

This builds and starts three services: `db` (Postgres), a one-off `migrate` step that applies pending Prisma migrations before `app` starts, `app` (the Next.js server), and `caddy` (reverse proxy + automatic HTTPS via Let's Encrypt).

Create the first admin account once, against the running stack:

```bash
docker compose run --rm -e ADMIN_USERNAME=admin -e ADMIN_PASSWORD='choose-a-strong-password' migrate npx tsx prisma/seed.ts
```

### Updating

```bash
git pull
docker compose up -d --build
```

`migrate` re-runs automatically and only applies new migrations; `app` won't start until it completes successfully.

### Backups

`scripts/backup.sh` runs `pg_dump` inside the `db` container and writes a gzipped dump to `./backups/daily` (with a monthly copy on the 1st), rotating old files. Schedule it on the host:

```bash
crontab -e
# 0 2 * * * /path/to/reservation-system/scripts/backup.sh >> /var/log/reservation-backup.log 2>&1
```

To restore: `gunzip -c backups/daily/reservation-<timestamp>.sql.gz | docker compose exec -T db psql -U <user> <db>`.

### Health check

`GET /api/health` checks database connectivity and returns `{"status":"ok"}` — useful for uptime monitoring.
# reservation-system
