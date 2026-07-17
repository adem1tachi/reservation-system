"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { getSession } from "@/lib/dal";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const LoginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export type LoginState = { error?: string } | undefined;

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Enter a username and password." };
  }

  const ip = await getClientIp();
  const allowed = await checkRateLimit("login", ip, 5, 15 * 60);
  if (!allowed) {
    return { error: "Too many login attempts. Try again in a few minutes." };
  }

  const { username, password } = parsed.data;
  const admin = await db.admin.findUnique({ where: { username } });

  // Always run a hash verification, even when no admin was found, so the
  // response time doesn't reveal whether the username exists.
  const passwordHash = admin?.passwordHash ?? "$argon2id$v=19$m=19456,t=2,p=1$0000000000000000000000$00000000000000000000000000000000";
  const valid = await verifyPassword(passwordHash, password);

  if (!admin || !valid) {
    return { error: "Invalid username or password." };
  }

  const session = await getSession();
  session.adminId = admin.id;
  session.username = admin.username;
  await session.save();

  redirect("/admin");
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/admin/login");
}
