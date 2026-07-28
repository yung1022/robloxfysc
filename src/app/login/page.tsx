import { AppShell } from "@/components/AppShell";
import { AuthForm } from "@/components/AuthForm";
import { readSnapshotCookie } from "@/lib/playerSnapshotServer";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const snap = await readSnapshotCookie();
  if (snap) redirect("/dashboard");

  return (
    <AppShell>
      <div className="auth-wrap">
        <AuthForm mode="login" />
      </div>
    </AppShell>
  );
}
