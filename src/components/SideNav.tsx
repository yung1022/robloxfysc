"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Dashboard", hint: "Stats & commands" },
  { href: "/battles", label: "Battles", hint: "Closing races" },
  { href: "/leaderboard", label: "Leaderboard", hint: "Top 50 MDM" },
  { href: "/login", label: "Sign In", hint: "Account access", guestOnly: true },
];

export function SideNav({
  username,
  channelName,
}: {
  username?: string | null;
  channelName?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="side-nav">
      <div className="brand-block">
        <p className="brand-mark">FYSC</p>
        <p className="brand-sub">Faking Your Subscriber Count</p>
      </div>

      <nav className="side-links">
        {LINKS.filter((link) => !(link.guestOnly && username)).map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`side-link ${active ? "active" : ""}`}
            >
              <span>{link.label}</span>
              <small>{link.hint}</small>
            </Link>
          );
        })}
      </nav>

      <div className="side-footer">
        {username ? (
          <>
            <div className="user-chip">
              <strong>{channelName || username}</strong>
              <span>@{username}</span>
            </div>
            <button type="button" className="ghost-btn" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <Link href="/login" className="ghost-btn linkish">
            Sign in to play
          </Link>
        )}
      </div>
    </aside>
  );
}
