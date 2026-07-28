import { SideNav } from "@/components/SideNav";
import { readSnapshotCookie } from "@/lib/playerSnapshotServer";

/** Nav uses the snapshot cookie — no Redis read on every page render. */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const snap = await readSnapshotCookie();

  return (
    <div className="app-shell">
      <SideNav username={snap?.username} channelName={snap?.channelName} />
      <main className="app-main">{children}</main>
    </div>
  );
}
