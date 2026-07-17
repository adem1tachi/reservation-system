import { randomBytes } from "node:crypto";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

async function main() {
  const username = process.env.ADMIN_USERNAME ?? "admin";
  const password = process.env.ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");
  const passwordHash = await hash(password);

  await db.admin.upsert({
    where: { username },
    update: {},
    create: { username, passwordHash },
  });

  if (!process.env.ADMIN_PASSWORD) {
    console.log(`\nSeeded admin account (dev password, change it):`);
    console.log(`  username: ${username}`);
    console.log(`  password: ${password}\n`);
  } else {
    console.log(`Seeded admin account "${username}".`);
  }

  await db.bookingService.upsert({
    where: { id: "seed-ping-pong" },
    update: {},
    create: {
      id: "seed-ping-pong",
      name: "Ping Pong Table",
      description: "Single table, first come first served within the slot.",
      daysOfWeek: [0, 1, 2, 3, 4], // Sunday - Thursday
      startTime: "08:00",
      endTime: "16:00",
      slotDurationMinutes: 30,
      bookingMode: "INSTANT",
      maxBookingsPerStudent: 2,
      limitPeriodType: "CALENDAR_WEEK",
      minAdvanceHours: 0,
      maxAdvanceDays: 7,
    },
  });

  await db.bookingService.upsert({
    where: { id: "seed-meeting-room" },
    update: {},
    create: {
      id: "seed-meeting-room",
      name: "Meeting Room A",
      description: "Requires admin approval before confirmation.",
      daysOfWeek: [0, 1, 2, 3, 4],
      startTime: "09:00",
      endTime: "17:00",
      slotDurationMinutes: 60,
      bookingMode: "APPROVAL",
      maxBookingsPerStudent: 1,
      limitPeriodType: "CALENDAR_DAY",
      minAdvanceHours: 24,
      maxAdvanceDays: 14,
    },
  });

  console.log("Seeded sample booking services.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
