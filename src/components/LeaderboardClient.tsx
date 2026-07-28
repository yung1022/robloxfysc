"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LiveSubCounter } from "@/components/LiveCounter";
import type { PublicPlayer } from "@/lib/types";

type BoardResponse = {
  updatedAt: number;
  players: PublicPlayer[];
};

const ROWS = 5;
const COLS = 10;

/**
 * Classic MDM Top 50 board:
 * 10 columns × 5 rows, filled top→bottom then left→right.
 *
 *   1  6 11 16 21 26 31 36 41 46
 *   2  7 12 17 22 27 32 37 42 47
 *   3  8 13 18 23 28 33 38 43 48
 *   4  9 14 19 24 29 34 39 44 49
 *   5 10 15 20 25 30 35 40 45 50
 */
function rankAt(col: number, row: number): number {
  return col * ROWS + row + 1;
}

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
    const id = setInterval(refresh, 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  const byRank = useMemo(() => {
    const map = new Map<number, PublicPlayer>();
    for (const player of players) {
      if (player.rank != null) map.set(player.rank, player);
    }
    return map;
  }, [players]);

  const columns = useMemo(
    () =>
      Array.from({ length: COLS }, (_, col) =>
        Array.from({ length: ROWS }, (_, row) => {
          const rank = rankAt(col, row);
          return { rank, player: byRank.get(rank) ?? null };
        })
      ),
    [byRank]
  );

  return (
    <div className="mdm-board">
      <header className="mdm-header">
        <div>
          <p className="mdm-kicker">LIVE · TOP 50</p>
          <h1>Most Subscribed Channels</h1>
          <p className="mdm-sub">
            5×10 board · DB refresh every 60s · live subs from formula
          </p>
        </div>
        <div className="mdm-pulse">
          <span className="pulse-dot" />
          LIVE
          {updatedAt ? (
            <time> · {new Date(updatedAt * 1000).toLocaleTimeString()}</time>
          ) : null}
        </div>
      </header>

      {error && <p className="form-error">{error}</p>}

      {!error && players.length === 0 && (
        <p className="mdm-empty-note">
          No signed-up channels yet — create an account to claim a spot.
        </p>
      )}

      <div
        className="mdm-columns"
        role="list"
        aria-label="Top 50 leaderboard in 5 rows and 10 columns"
      >
        {columns.map((column, colIndex) => (
          <div
            key={`col-${colIndex}`}
            className="mdm-column"
            role="group"
            aria-label={`Ranks ${rankAt(colIndex, 0)} to ${rankAt(colIndex, ROWS - 1)}`}
          >
            {column.map(({ rank, player }) => {
              const medal =
                rank === 1
                  ? "gold"
                  : rank === 2
                    ? "silver"
                    : rank === 3
                      ? "bronze"
                      : "";

              if (!player) {
                return (
                  <div key={rank} className="mdm-entry empty" role="listitem">
                    <span className="mdm-entry-rank">{rank}</span>
                    <div className="mdm-entry-body">
                      <span className="mdm-entry-name">—</span>
                      <span className="mdm-entry-subs">—</span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={player.id}
                  className={`mdm-entry ${medal}`}
                  role="listitem"
                >
                  <span className="mdm-entry-rank">{rank}</span>
                  <div className="mdm-entry-body">
                    <span className="mdm-entry-name" title={player.channelName}>
                      {player.channelName}
                    </span>
                    <span className="mdm-entry-subs">
                      <LiveSubCounter
                        storedSubs={player.storedSubs ?? player.subs}
                        growth={player.growth}
                        gainGrowthTime={player.gainGrowthTime}
                      />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
