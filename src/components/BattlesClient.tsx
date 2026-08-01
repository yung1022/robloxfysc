"use client";

import { useCallback, useEffect, useState } from "react";
import { formatEta, type Battle } from "@/lib/battles";
import { formatCount, formatGrowth } from "@/lib/growth";

type BattlesResponse = {
  updatedAt: number;
  battles: Battle[];
};

export function BattlesClient() {
  const [battles, setBattles] = useState<Battle[]>([]);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/battles");
      const json = (await res.json()) as BattlesResponse;
      if (!res.ok) throw new Error("Failed to load battles");
      setBattles(json.battles);
      setUpdatedAt(json.updatedAt);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 15_000);
    return () => clearInterval(id);
  }, [refresh]);

  return (
    <div className="battles-board panel">
      <header className="battles-header">
        <div>
          <p className="mdm-kicker">LIVE · RACES</p>
          <h1>Battles</h1>
          <p className="mdm-sub">
            Closing gaps where a channel is about to surpass the one above them.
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

      {!error && battles.length === 0 && (
        <p className="mdm-empty-note">
          No closing races right now. Grow faster than the channel above you to start a
          battle.
        </p>
      )}

      <div className="battles-list" role="list">
        {battles.map((battle) => {
          const gapPct = Math.min(
            100,
            Math.max(
              4,
              (battle.challenger.subscribers /
                Math.max(1, battle.leader.subscribers)) *
                100,
            ),
          );

          return (
            <article
              key={`${battle.leader.id}-${battle.challenger.id}`}
              className={`battle-card ${battle.closing ? "closing" : ""}`}
              role="listitem"
            >
              <div className="battle-meta">
                <span className="battle-tag">
                  {battle.etaSeconds !== null ? "Overtake soon" : "Gap closing"}
                </span>
                <span className="battle-eta">ETA {formatEta(battle.etaSeconds)}</span>
              </div>

              <div className="battle-sides">
                <div className="battle-side leader">
                  <span className="battle-role">Holding</span>
                  <strong title={battle.leader.channelName}>
                    {battle.leader.channelName}
                  </strong>
                  <span className="battle-subs">
                    {formatCount(battle.leader.subscribers)}
                  </span>
                  <small>{formatGrowth(battle.leader.growth)}</small>
                </div>

                <div className="battle-vs" aria-hidden>
                  VS
                </div>

                <div className="battle-side challenger">
                  <span className="battle-role">Chasing</span>
                  <strong title={battle.challenger.channelName}>
                    {battle.challenger.channelName}
                  </strong>
                  <span className="battle-subs">
                    {formatCount(battle.challenger.subscribers)}
                  </span>
                  <small>{formatGrowth(battle.challenger.growth)}</small>
                </div>
              </div>

              <div className="battle-gap">
                <div className="battle-gap-bar" aria-hidden>
                  <span style={{ width: `${gapPct}%` }} />
                </div>
                <p>
                  Gap{" "}
                  <strong>{formatCount(battle.gap)}</strong> subscribers
                  {battle.closing ? " · closing" : ""}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
