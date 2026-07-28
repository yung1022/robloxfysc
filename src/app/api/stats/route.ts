import { NextResponse } from "next/server";
import { getCurrentPlayer } from "@/lib/auth";
import { nowUnix } from "@/lib/growth";
import { COMMAND_REWARDS, type CommandType } from "@/lib/types";
import {
  playerToSnapshot,
  snapshotToPublicPlayer,
  cooldownsFromSnapshot,
} from "@/lib/playerSnapshot";
import { readSnapshotCookie, writeSnapshotCookie } from "@/lib/playerSnapshotServer";


/**
 * Prefer the snapshot cookie (no Redis). Only hit the DB when no snapshot exists.
 * Clients should calculate live subs/views locally and only call this once.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get("refresh") === "1";
  const now = nowUnix();

  if (!force) {
    const snap = await readSnapshotCookie();
    if (snap) {
      return NextResponse.json({
        player: snapshotToPublicPlayer(snap, now),
        cooldowns: cooldownsFromSnapshot(snap, now),
        commands: COMMAND_REWARDS,
        source: "cookie",
      });
    }
  }

  const player = await getCurrentPlayer();
  if (!player) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snap = playerToSnapshot(player, now);
  await writeSnapshotCookie(snap);

  const cooldowns: Record<CommandType, number> = cooldownsFromSnapshot(snap, now);

  return NextResponse.json({
    player: snapshotToPublicPlayer(snap, now),
    cooldowns,
    commands: COMMAND_REWARDS,
    source: "db",
  });
}
