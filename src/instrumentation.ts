export async function register() {
  // Guard against the edge runtime, which can't run node-cron or touch the DB.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const cron = await import("node-cron");
  const { expireOverdueReservations } = await import("@/lib/data/expire-reservations");

  cron.schedule("*/5 * * * *", async () => {
    try {
      const count = await expireOverdueReservations();
      if (count > 0) {
        console.log(`[auto-expire] expired ${count} overdue reservation(s)`);
      }
    } catch (err) {
      console.error("[auto-expire] sweep failed", err);
    }
  });
}
