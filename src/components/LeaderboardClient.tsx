"use client";

import { useCallback, useEffect, useState } from "react";
import { LiveCounter } from "@/components/LiveCounter";
import { formatGrowth } from "@/lib/growth";
import type { PublicPlayer } from "@/lib/types";

type BoardResponse = {
  updatedAt: number;
  players: PublicPlayer[];
};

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

  return (
    <div className="mdm-board">
      <header className="mdm-header">
        <div>
          <p className="mdm-kicker">LIVE · MDM STYLE</p>
          <h1>Top 50 Channels</h1>
          <p className="mdm-sub">
            Real-time subscriber estimates ranked by live growth.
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

      <div className="mdm-table" role="table" aria-label="Top 50 leaderboard">
        <div className="mdm-row mdm-head" role="row">
          <span role="columnheader">#</span>
          <span role="columnheader">Channel</span>
          <span role="columnheader">Subscribers</span>
          <span role="columnheader">Growth</span>
          <span role="columnheader">Gap</span>
        </div>

        {players.map((player, index) => {
          const next = players[index + 1];
          const gap = next ? player.subs - next.subs : 0;
          const medal =
            player.rank === 1 ? "gold" : player.rank === 2 ? "silver" : player.rank === 3 ? "bronze" : "";

          return (
            <div
              key={player.id}
              className={`mdm-row ${medal}`}
              role="row"
              style={{ animationDelay: `${index * 18}ms` }}
            >
              <span className="mdm-rank" role="cell">
                {player.rank}
              </span>
              <span className="mdm-channel" role="cell">
                <span className="avatar" aria-hidden>
                  {player.channelName.slice(0, 1).toUpperCase()}
                </span>
                <span>
                  <strong>{player.channelName}</strong>
                  <small>@{player.username}</small>
                </span>
              </span>
              <span className="mdm-subs" role="cell">
                <LiveCounter value={player.subs} growthPerSec={player.growth} />
              </span>
              <span className="mdm-growth" role="cell">
                {formatGrowth(player.growth)}
              </span>
              <span className="mdm-gap" role="cell">
                {next ? (
                  <>
                    −
                    <LiveCounter
                      value={gap}
                      growthPerSec={player.growth - next.growth}
                    />
                  </>
                ) : (
                  "—"
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
