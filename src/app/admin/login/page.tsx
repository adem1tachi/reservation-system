import { redirect } from "next/navigation";
import { getSession } from "@/lib/dal";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session.adminId) {
    redirect("/admin");
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-20">
      <h1 className="text-2xl font-semibold">Admin sign in</h1>
      <LoginForm />
    </main>
  );
}
