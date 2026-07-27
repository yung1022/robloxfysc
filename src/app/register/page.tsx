import { AppShell } from "@/components/AppShell";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentPlayer } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function RegisterPage() {
  const player = await getCurrentPlayer();
  if (player) redirect("/dashboard");

  return (
    <AppShell>
      <div className="auth-wrap">
        <AuthForm mode="register" />
      </div>
    </AppShell>
  );
}
