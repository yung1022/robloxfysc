import { AppShell } from "@/components/AppShell";
import { AuthForm } from "@/components/AuthForm";
import { readSnapshotCookie } from "@/lib/playerSnapshotServer";
import { redirect } from "next/navigation";

export default async function RegisterPage() {
  const snap = await readSnapshotCookie();
  if (snap) redirect("/dashboard");

  return (
    <AppShell>
      <div className="auth-wrap">
        <AuthForm mode="register" />
      </div>
    </AppShell>
  );
}
