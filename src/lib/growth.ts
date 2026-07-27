import type { Player, PublicPlayer } from "./types";

/** Current Unix time in seconds. */
export function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * Live subscriber count from stored baseline + growth over elapsed time.
 * currentSubs = subs + growth * (now - gainGrowthTime)
 */
export function calculateSubs(
  player: Pick<Player, "subs" | "growth" | "gainGrowthTime">,
  now: number = nowUnix()
): number {
  const elapsed = Math.max(0, now - player.gainGrowthTime);
  return player.subs + player.growth * elapsed;
}

/**
 * Views also accrue passively from growth (views grow faster than subs).
 */
export function calculateViews(
  player: Pick<Player, "views" | "growth" | "gainGrowthTime">,
  now: number = nowUnix()
): number {
  const elapsed = Math.max(0, now - player.gainGrowthTime);
  return player.views + player.growth * elapsed * 18;
}

/**
 * When growth is gained:
 * 1. Lock in calculated subs/views from prior growth + gainGrowthTime
 * 2. Add the new growth (and optional instant views)
 * 3. Set gainGrowthTime to current Unix time
 */
export function applyGrowthGain<T extends Pick<Player, "subs" | "views" | "growth" | "gainGrowthTime">>(
  player: T,
  growthGain: number,
  viewGain: number = 0,
  now: number = nowUnix()
): T {
  const calculatedSubs = calculateSubs(player, now);
  const calculatedViews = calculateViews(player, now);

  return {
    ...player,
    subs: calculatedSubs,
    views: calculatedViews + viewGain,
    growth: player.growth + growthGain,
    gainGrowthTime: now,
  };
}

/** Refresh stored baseline without changing growth (useful before reads that persist). */
export function settleStats<T extends Pick<Player, "subs" | "views" | "growth" | "gainGrowthTime">>(
  player: T,
  now: number = nowUnix()
): T {
  return {
    ...player,
    subs: calculateSubs(player, now),
    views: calculateViews(player, now),
    gainGrowthTime: now,
  };
}

export function toPublicPlayer(
  player: Player,
  now: number = nowUnix(),
  rank?: number
): PublicPlayer {
  return {
    id: player.id,
    username: player.username,
    channelName: player.channelName,
    subs: calculateSubs(player, now),
    views: calculateViews(player, now),
    growth: player.growth,
    gainGrowthTime: player.gainGrowthTime,
    rank,
  };
}

export function formatCount(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(2)}K`;
  return Math.floor(n).toLocaleString("en-US");
}

export function formatGrowth(growthPerSec: number): string {
  const perDay = growthPerSec * 86400;
  if (perDay >= 1_000_000) return `+${(perDay / 1_000_000).toFixed(2)}M/day`;
  if (perDay >= 1_000) return `+${(perDay / 1_000).toFixed(2)}K/day`;
  if (perDay >= 1) return `+${perDay.toFixed(1)}/day`;
  return `+${growthPerSec.toFixed(4)}/s`;
}
