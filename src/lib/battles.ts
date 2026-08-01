import { calculateSubs } from "./growth";
import type { Player } from "./types";

export type Battle = {
  leader: {
    id: string;
    username: string;
    channelName: string;
    subscribers: number;
    growth: number;
  };
  challenger: {
    id: string;
    username: string;
    channelName: string;
    subscribers: number;
    growth: number;
  };
  gap: number;
  /** Seconds until challenger is projected to overtake, or null if not within lookahead. */
  etaSeconds: number | null;
  closing: boolean;
};

const MAX_LOOKAHEAD_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SAMPLE_STEP_SECONDS = 60;

function projectedAt(
  player: Pick<Player, "subs" | "growth" | "gainGrowthTime">,
  at: number,
): number {
  return calculateSubs(player, at);
}

/**
 * Estimate when challenger (fewer subs) overtakes leader.
 * Uses coarse scan + binary search over projected subscriber curves.
 */
export function estimateOvertakeEtaSeconds(
  leader: Pick<Player, "subs" | "growth" | "gainGrowthTime">,
  challenger: Pick<Player, "subs" | "growth" | "gainGrowthTime">,
  now: number,
): number | null {
  const leaderNow = projectedAt(leader, now);
  const challengerNow = projectedAt(challenger, now);
  if (challengerNow >= leaderNow) {
    return 0;
  }

  // Challenger needs a higher long-run ceiling to catch up within the window.
  const leaderCeil = projectedAt(leader, now + MAX_LOOKAHEAD_SECONDS);
  const challengerCeil = projectedAt(challenger, now + MAX_LOOKAHEAD_SECONDS);
  if (challengerCeil <= leaderCeil) {
    return null;
  }

  let prevT = 0;
  for (let t = SAMPLE_STEP_SECONDS; t <= MAX_LOOKAHEAD_SECONDS; t += SAMPLE_STEP_SECONDS) {
    const l = projectedAt(leader, now + t);
    const c = projectedAt(challenger, now + t);
    if (c >= l) {
      let lo = prevT;
      let hi = t;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        const lm = projectedAt(leader, now + mid);
        const cm = projectedAt(challenger, now + mid);
        if (cm >= lm) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      return hi;
    }
    prevT = t;
  }

  return null;
}

export function detectBattles(players: Player[], now: number, limit = 20): Battle[] {
  const ranked = [...players].sort(
    (a, b) => calculateSubs(b, now) - calculateSubs(a, now),
  );

  const battles: Battle[] = [];

  for (let i = 0; i < ranked.length - 1; i++) {
    const leader = ranked[i];
    const challenger = ranked[i + 1];
    const leaderSubs = projectedAt(leader, now);
    const challengerSubs = projectedAt(challenger, now);
    const gap = Math.max(0, leaderSubs - challengerSubs);

    // Closing if challenger has higher growth potential (will pull in over time).
    const closing = challenger.growth > leader.growth && gap > 0;
    const etaSeconds = estimateOvertakeEtaSeconds(leader, challenger, now);

    if (!closing && etaSeconds === null) {
      continue;
    }

    battles.push({
      leader: {
        id: leader.id,
        username: leader.username,
        channelName: leader.channelName,
        subscribers: leaderSubs,
        growth: leader.growth,
      },
      challenger: {
        id: challenger.id,
        username: challenger.username,
        channelName: challenger.channelName,
        subscribers: challengerSubs,
        growth: challenger.growth,
      },
      gap,
      etaSeconds,
      closing: closing || etaSeconds !== null,
    });
  }

  battles.sort((a, b) => {
    const ae = a.etaSeconds ?? Number.POSITIVE_INFINITY;
    const be = b.etaSeconds ?? Number.POSITIVE_INFINITY;
    if (ae !== be) return ae - be;
    return a.gap - b.gap;
  });

  return battles.slice(0, limit);
}

export function formatEta(seconds: number | null): string {
  if (seconds === null) return "Not soon";
  if (seconds <= 0) return "Any moment";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
  if (seconds < 86400) {
    const h = Math.floor(seconds / 3600);
    const m = Math.ceil((seconds % 3600) / 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  return h > 0 ? `${d}d ${h}h` : `${d}d`;
}
