"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LiveCounter } from "@/components/LiveCounter";
import { formatGrowth } from "@/lib/growth";
import type { PublicPlayer } from "@/lib/types";

type BoardResponse = {
  updatedAt: number;
  players: PublicPlayer[];
};

const ROWS = 5;
const COLS = 10;
const CAPACITY = ROWS * COLS;

export function LeaderboardClient() {
  const [players, setPlayers] = useState<PublicPlayer[]>([]);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard");
      const json = (await res.json()) as BoardResponse;
      if (!res.ok) throw new Error("Failed to load leaderboard");
      setPlayers(json.players);
      setUpdatedAt(json.updatedAt);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  const byRank = useMemo(() => {
    const map = new Map<number, PublicPlayer>();
    for (const player of players) {
      if (player.rank != null) map.set(player.rank, player);
    }
    return map;
  }, [players]);

  // Ranks 1..50 in order; CSS grid-auto-flow:column fills top→bottom, left→right.
  const ranks = useMemo(
    () => Array.from({ length: CAPACITY }, (_, i) => i + 1),
    []
  );

  return (
    <div className="mdm-board">
      <header className="mdm-header">
        <div>
          <p className="mdm-kicker">LIVE · MDM STYLE</p>
          <h1>Top 50 Channels</h1>
          <p className="mdm-sub">
            5 rows × 10 columns · filled top to bottom, left to right.
          </p>
        </div>
        <div className="mdm-pulse">
          <span className="pulse-dot" />
          LIVE
          {updatedAt ? (
            <time> · refreshed {new Date(updatedAt * 1000).toLocaleTimeString()}</time>
          ) : null}
        </div>
      </header>

      {error && <p className="form-error">{error}</p>}

      {!error && players.length === 0 && (
        <p className="mdm-sub" style={{ marginBottom: "1rem" }}>
          No real channels yet. Sign up and post content to appear here.
        </p>
      )}

      <div
        className="mdm-grid"
        role="list"
        aria-label="Top 50 leaderboard, 5 rows by 10 columns"
      >
        {ranks.map((rank) => {
          const player = byRank.get(rank);
          if (!player) {
            return (
              <div key={`empty-${rank}`} className="mdm-cell empty" role="listitem">
                <span className="mdm-rank">{rank}</span>
                <span className="mdm-channel-name">—</span>
                <span className="mdm-subs muted-dash">—</span>
              </div>
            );
          }

          const next = byRank.get(rank + 1);
          const gap = next ? player.subs - next.subs : 0;
          const medal =
            rank === 1 ? "gold" : rank === 2 ? "silver" : rank === 3 ? "bronze" : "";

          return (
            <div
              key={player.id}
              className={`mdm-cell ${medal}`}
              role="listitem"
              style={{ animationDelay: `${rank * 12}ms` }}
            >
              <span className="mdm-rank">{rank}</span>
              <span className="mdm-channel-name" title={player.channelName}>
                {player.channelName}
              </span>
              <span className="mdm-subs">
                <LiveCounter value={player.subs} growthPerSec={player.growth} />
              </span>
              <span className="mdm-meta">
                <span className="mdm-growth">{formatGrowth(player.growth)}</span>
                {next ? (
                  <span className="mdm-gap">
                    −
                    <LiveCounter
                      value={gap}
                      growthPerSec={player.growth - next.growth}
                    />
                  </span>
                ) : (
                  <span className="mdm-gap">—</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
