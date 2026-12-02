import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "owner" ? "/dashboard" : "/kasir");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-night px-4 py-10">
      <LoginForm />
    </main>
  );
}
