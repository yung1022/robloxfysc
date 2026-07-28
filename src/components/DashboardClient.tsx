"use client";

import { useCallback, useEffect, useState } from "react";
import { LiveSubCounter, LiveViewCounter } from "@/components/LiveCounter";
import { formatGrowth } from "@/lib/growth";
import type { CommandType, PublicPlayer } from "@/lib/types";

type StatsResponse = {
  player: PublicPlayer;
  cooldowns: Record<CommandType, number>;
  commands: Record<
    CommandType,
    { growth: number; views: number; cooldownSec: number; label: string; description: string }
  >;
};

export function DashboardClient() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<CommandType | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/stats");
    if (!res.ok) {
      setError("Please sign in to view your dashboard.");
      setData(null);
      return;
    }
    const json = (await res.json()) as StatsResponse;
    setData(json);
    setError("");
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [refresh]);

  useEffect(() => {
    const id = setInterval(() => {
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
      await refresh();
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
          <p className="lede">Track live stats and post content to gain growth.</p>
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
                  +{cmd.growth.toFixed(3)} growth/s · +{cmd.views.toLocaleString()} views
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
