import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { readSnapshotCookie } from "@/lib/playerSnapshotServer";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const snap = await readSnapshotCookie();
  if (snap) redirect("/dashboard");

  return (
    <AppShell>
      <section className="home-hero">
        <p className="eyebrow">FYSC</p>
        <h1>Faking Your Subscriber Count</h1>
        <p>
          Build a channel, post content to gain growth, watch subscribers climb in
          real time, catch closing races in Battles, and climb the Top 50 MDM-style
          leaderboard.
        </p>
        <div className="home-actions">
          <Link className="primary-btn" href="/register">
            Create channel
          </Link>
          <Link className="ghost-btn linkish" href="/login">
            Sign in
          </Link>
          <Link className="ghost-btn linkish" href="/battles">
            Watch battles
          </Link>
          <Link className="ghost-btn linkish" href="/leaderboard">
            View Top 50
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
