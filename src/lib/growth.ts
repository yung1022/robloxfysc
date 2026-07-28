import type { Player, PublicPlayer } from "./types";

/** Current Unix time in seconds. */
export function nowUnix(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * Subscribers gained since the last upload:
 * growth * (1 - 0.99999^(0.2 * (now - lastUploadUnix)))
 */
export function subsGainedSinceUpload(growth: number, elapsedSec: number): number {
  const elapsed = Math.max(0, elapsedSec);
  if (growth === 0 || elapsed === 0) return 0;
  const factor = Math.pow(0.99999, 0.2 * elapsed);
  if (!Number.isFinite(factor)) return growth;
  return growth * (1 - factor);
}

/**
 * Live subscriber count from stored baseline + asymptotic gain since last upload.
 */
export function calculateSubs(
  player: Pick<Player, "subs" | "growth" | "gainGrowthTime">,
  now: number = nowUnix()
): number {
  const elapsed = Math.max(0, now - player.gainGrowthTime);
  return player.subs + subsGainedSinceUpload(player.growth, elapsed);
}

/**
 * Views also accrue passively from growth (views grow faster than subs).
 * Kept as the existing linear views logic.
 */
export function calculateViews(
  player: Pick<Player, "views" | "growth" | "gainGrowthTime">,
  now: number = nowUnix()
): number {
  const elapsed = Math.max(0, now - player.gainGrowthTime);
  return player.views + player.growth * elapsed * 18;
}

/**
 * When a video/short/live is uploaded:
 * 1. Add subs gained since last upload via the asymptotic formula
 * 2. Keep views settle + instant view gain
 * 3. Add growth
 * 4. Set last-upload time (gainGrowthTime) to now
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
    /** Live estimated subscribers (baseline + asymptotic gain since last upload). */
    subs: calculateSubs(player, now),
    /** Stored baseline used by the live counter formula. */
    storedSubs: player.subs,
    views: calculateViews(player, now),
    storedViews: player.views,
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

export function formatGrowth(growth: number): string {
  // Growth is the asymptotic sub potential for the current upload period.
  if (growth >= 1_000_000) return `${(growth / 1_000_000).toFixed(2)}M pot.`;
  if (growth >= 1_000) return `${(growth / 1_000).toFixed(2)}K pot.`;
  if (growth >= 1) return `${growth.toFixed(2)} pot.`;
  return `${growth.toFixed(4)} pot.`;
}
