import type { CommandType, PublicPlayer } from "./types";
import { COMMAND_REWARDS } from "./types";
import { nowUnix, toPublicPlayer } from "./growth";
import type { Player } from "./types";

export const SNAPSHOT_COOKIE = "fysc_snap";
export const SNAPSHOT_DAYS = 14;

/** Lightweight player snapshot cached in a client-readable cookie. */
export type PlayerSnapshot = {
  id: string;
  username: string;
  channelName: string;
  storedSubs: number;
  storedViews: number;
  growth: number;
  gainGrowthTime: number;
  lastCommandAt: Record<CommandType, number>;
  savedAt: number;
};

export function playerToSnapshot(player: Player, now: number = nowUnix()): PlayerSnapshot {
  return {
    id: player.id,
    username: player.username,
    channelName: player.channelName,
    storedSubs: player.subs,
    storedViews: player.views,
    growth: player.growth,
    gainGrowthTime: player.gainGrowthTime,
    lastCommandAt: {
      video: player.lastCommandAt?.video ?? 0,
      shorts: player.lastCommandAt?.shorts ?? 0,
      live: player.lastCommandAt?.live ?? 0,
    },
    savedAt: now,
  };
}

export function snapshotToPublicPlayer(
  snap: PlayerSnapshot,
  now: number = nowUnix()
): PublicPlayer {
  return toPublicPlayer(
    {
      id: snap.id,
      username: snap.username,
      passwordHash: "x",
      channelName: snap.channelName,
      subs: snap.storedSubs,
      views: snap.storedViews,
      growth: snap.growth,
      gainGrowthTime: snap.gainGrowthTime,
      createdAt: snap.savedAt,
      lastCommandAt: snap.lastCommandAt,
    },
    now
  );
}

export function cooldownsFromSnapshot(
  snap: PlayerSnapshot,
  now: number = nowUnix()
): Record<CommandType, number> {
  return {
    video: Math.max(0, COMMAND_REWARDS.video.cooldownSec - (now - (snap.lastCommandAt.video || 0))),
    shorts: Math.max(
      0,
      COMMAND_REWARDS.shorts.cooldownSec - (now - (snap.lastCommandAt.shorts || 0))
    ),
    live: Math.max(0, COMMAND_REWARDS.live.cooldownSec - (now - (snap.lastCommandAt.live || 0))),
  };
}

export function encodeSnapshot(snap: PlayerSnapshot): string {
  return encodeURIComponent(JSON.stringify(snap));
}

export function decodeSnapshot(raw: string | undefined | null): PlayerSnapshot | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as PlayerSnapshot;
    if (!parsed?.id || typeof parsed.growth !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function publicPlayerToSnapshot(
  player: PublicPlayer,
  lastCommandAt: Record<CommandType, number>,
  now: number = nowUnix()
): PlayerSnapshot {
  return {
    id: player.id,
    username: player.username,
    channelName: player.channelName,
    storedSubs: player.storedSubs ?? player.subs,
    storedViews: player.storedViews ?? player.views,
    growth: player.growth,
    gainGrowthTime: player.gainGrowthTime,
    lastCommandAt,
    savedAt: now,
  };
}

/** Client-side cookie helpers (document.cookie). */
export function readSnapshotFromDocument(): PlayerSnapshot | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${SNAPSHOT_COOKIE}=([^;]*)`));
  return decodeSnapshot(match?.[1] ?? null);
}

export function writeSnapshotToDocument(snap: PlayerSnapshot): void {
  if (typeof document === "undefined") return;
  const maxAge = SNAPSHOT_DAYS * 24 * 60 * 60;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SNAPSHOT_COOKIE}=${encodeSnapshot(snap)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}
