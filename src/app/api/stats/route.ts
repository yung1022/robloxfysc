import { NextResponse } from "next/server";
import { getCurrentPlayer } from "@/lib/auth";
import { toPublicPlayer, nowUnix } from "@/lib/growth";
import { COMMAND_REWARDS, type CommandType } from "@/lib/types";

export async function GET() {
  const player = await getCurrentPlayer();
  if (!player) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = nowUnix();
  const cooldowns: Record<CommandType, number> = {
    video: Math.max(0, COMMAND_REWARDS.video.cooldownSec - (now - (player.lastCommandAt.video || 0))),
    shorts: Math.max(0, COMMAND_REWARDS.shorts.cooldownSec - (now - (player.lastCommandAt.shorts || 0))),
    live: Math.max(0, COMMAND_REWARDS.live.cooldownSec - (now - (player.lastCommandAt.live || 0))),
  };

  return NextResponse.json({
    player: toPublicPlayer(player, now),
    cooldowns,
    commands: COMMAND_REWARDS,
  });
}
