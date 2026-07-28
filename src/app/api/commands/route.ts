import { NextResponse } from "next/server";
import { getCurrentPlayer } from "@/lib/auth";
import { updatePlayer } from "@/lib/db";
import { applyGrowthGain, nowUnix, toPublicPlayer } from "@/lib/growth";
import { COMMAND_REWARDS, type CommandType } from "@/lib/types";
import { playerToSnapshot, cooldownsFromSnapshot } from "@/lib/playerSnapshot";
import { writeSnapshotCookie } from "@/lib/playerSnapshotServer";

const VALID: CommandType[] = ["video", "shorts", "live"];

/**
 * Only DB write path for gameplay. Settles subs/views, adds growth, refreshes snapshot cookie.
 */
export async function POST(request: Request) {
  const current = await getCurrentPlayer();
  if (!current) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const command = String(body.command ?? "") as CommandType;
    if (!VALID.includes(command)) {
      return NextResponse.json({ error: "Invalid command" }, { status: 400 });
    }

    const reward = COMMAND_REWARDS[command];
    const now = nowUnix();

    const updated = await updatePlayer(current.id, (player) => {
      const last = player.lastCommandAt?.[command] ?? 0;
      const remaining = reward.cooldownSec - (now - last);
      if (remaining > 0) {
        throw new Error(`Command on cooldown (${remaining}s left)`);
      }

      const next = applyGrowthGain(player, reward.growth, reward.views, now);
      return {
        ...next,
        lastCommandAt: {
          ...player.lastCommandAt,
          [command]: now,
        },
      };
    });

    const snap = playerToSnapshot(updated, now);
    await writeSnapshotCookie(snap);

    return NextResponse.json({
      player: toPublicPlayer(updated, now),
      cooldowns: cooldownsFromSnapshot(snap, now),
      commands: COMMAND_REWARDS,
      gained: { growth: reward.growth, views: reward.views },
      message: `${reward.label} published! +${reward.growth.toFixed(3)} growth`,
      source: "db",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Command failed";
    const status = message.includes("cooldown") ? 429 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
