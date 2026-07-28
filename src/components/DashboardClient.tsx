"use client";

import { useEffect, useState } from "react";
import { LiveSubCounter, LiveViewCounter } from "@/components/LiveCounter";
import { formatGrowth, nowUnix } from "@/lib/growth";
import type { CommandType, PublicPlayer } from "@/lib/types";
import { COMMAND_REWARDS } from "@/lib/types";
import {
  cooldownsFromSnapshot,
  readSnapshotFromDocument,
  snapshotToPublicPlayer,
  writeSnapshotToDocument,
  type PlayerSnapshot,
} from "@/lib/playerSnapshot";

type StatsResponse = {
  player: PublicPlayer;
  cooldowns: Record<CommandType, number>;
  commands: typeof COMMAND_REWARDS;
  source?: string;
};

function statsFromSnapshot(snap: PlayerSnapshot): StatsResponse {
  const now = nowUnix();
  return {
    player: snapshotToPublicPlayer(snap, now),
    cooldowns: cooldownsFromSnapshot(snap, now),
    commands: COMMAND_REWARDS,
    source: "cookie",
  };
}

export function DashboardClient() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<CommandType | null>(null);

  // Cookie-first: calculate live stats locally. Redis only if cookie missing or on post.
  useEffect(() => {
    const local = readSnapshotFromDocument();
    if (local) {
      setData(statsFromSnapshot(local));
      return;
    }

    let cancelled = false;
    (async () => {
      const res = await fetch("/api/stats");
      if (cancelled) return;
      if (!res.ok) {
        setError("Please sign in to view your dashboard.");
        setData(null);
        return;
      }
      // Server Set-Cookie seeds fysc_snap; prefer reading it.
      const seeded = readSnapshotFromDocument();
      if (seeded) {
        setData(statsFromSnapshot(seeded));
        setError("");
        return;
      }
      const json = (await res.json()) as StatsResponse;
      setData(json);
      setError("");
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Local cooldown tick from cookie snapshot — no Redis.
  useEffect(() => {
    const id = setInterval(() => {
      const snap = readSnapshotFromDocument();
      if (snap) {
        setData(statsFromSnapshot(snap));
        return;
      }
      setData((prev) => {
        if (!prev) return prev;
        const next = {
          video: Math.max(0, prev.cooldowns.video - 1),
          shorts: Math.max(0, prev.cooldowns.shorts - 1),
          live: Math.max(0, prev.cooldowns.live - 1),
        };
        if (
          next.video === prev.cooldowns.video &&
          next.shorts === prev.cooldowns.shorts &&
          next.live === prev.cooldowns.live
        ) {
          return prev;
        }
        return { ...prev, cooldowns: next };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  async function runCommand(command: CommandType) {
    setBusy(command);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Command failed");
      setMessage(json.message);

      const snap = readSnapshotFromDocument();
      if (snap) {
        writeSnapshotToDocument(snap);
        setData(statsFromSnapshot(snap));
      } else if (json.player && json.cooldowns) {
        setData({
          player: json.player,
          cooldowns: json.cooldowns,
          commands: json.commands || COMMAND_REWARDS,
          source: "db",
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Command failed");
    } finally {
      setBusy(null);
    }
  }

  if (error && !data) {
    return (
      <section className="panel">
        <h1>Dashboard</h1>
        <p className="form-error">{error}</p>
        <a className="primary-btn" href="/login">
          Sign in
        </a>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="panel">
        <h1>Dashboard</h1>
        <p className="muted">Loading channel stats…</p>
      </section>
    );
  }

  const { player, cooldowns, commands } = data;

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div>
          <p className="eyebrow">Channel dashboard</p>
          <h1>{player.channelName}</h1>
          <p className="lede">
            Live subs/views are calculated from your cookie snapshot. Redis is only
            used when you post.
          </p>
        </div>
      </header>

      <section className="stats-grid" aria-label="Stats viewer">
        <article className="stat-tile accent">
          <p className="stat-label">Subscribers</p>
          <LiveSubCounter
            className="stat-value"
            storedSubs={player.storedSubs ?? player.subs}
            growth={player.growth}
            gainGrowthTime={player.gainGrowthTime}
          />
          <p className="stat-meta">
            growth × (1 − 0.99999^(0.2 × seconds since last upload))
          </p>
        </article>
        <article className="stat-tile">
          <p className="stat-label">Views</p>
          <LiveViewCounter
            className="stat-value"
            storedViews={player.storedViews ?? player.views}
            growth={player.growth}
            gainGrowthTime={player.gainGrowthTime}
          />
          <p className="stat-meta">Lifetime view count</p>
        </article>
        <article className="stat-tile">
          <p className="stat-label">Growth</p>
          <p className="stat-value growth">{formatGrowth(player.growth)}</p>
          <p className="stat-meta">{player.growth.toFixed(4)} growth potential</p>
        </article>
      </section>

      <section className="commands" aria-label="Growth commands">
        <div className="section-head">
          <h2>Commands</h2>
          <p>Post videos, shorts, or go live to gain growth.</p>
        </div>

        <div className="command-grid">
          {(Object.keys(commands) as CommandType[]).map((key) => {
            const cmd = commands[key];
            const cd = cooldowns[key];
            const disabled = busy === key || cd > 0;
            return (
              <button
                key={key}
                type="button"
                className={`command-card ${key}`}
                disabled={disabled}
                onClick={() => runCommand(key)}
              >
                <span className="cmd-label">{cmd.label}</span>
                <span className="cmd-desc">{cmd.description}</span>
                <span className="cmd-reward">
                  +{cmd.growth.toFixed(3)} growth · +{cmd.views.toLocaleString()} views
                </span>
                <span className="cmd-state">
                  {busy === key
                    ? "Publishing…"
                    : cd > 0
                      ? `Cooldown ${cd}s`
                      : "Ready"}
                </span>
              </button>
            );
          })}
        </div>

        {message && <p className="form-success">{message}</p>}
        {error && <p className="form-error">{error}</p>}
      </section>
    </div>
  );
}
