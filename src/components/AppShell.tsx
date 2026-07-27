import { SideNav } from "@/components/SideNav";
import { getCurrentPlayer } from "@/lib/auth";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const player = await getCurrentPlayer();

  return (
    <div className="app-shell">
      <SideNav username={player?.username} channelName={player?.channelName} />
      <main className="app-main">{children}</main>
    </div>
  );
}
