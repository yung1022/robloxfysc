import { NextResponse } from "next/server";
import { isRealPlayer, readDb } from "@/lib/db";
import { calculateSubs, nowUnix, toPublicPlayer } from "@/lib/growth";

export async function GET() {
  const db = await readDb();
  const now = nowUnix();

  const ranked = db.players
    .filter(isRealPlayer)
    .map((player) => ({ player, liveSubs: calculateSubs(player, now) }))
    .sort((a, b) => b.liveSubs - a.liveSubs)
    .slice(0, 50)
    .map((entry, index) => toPublicPlayer(entry.player, now, index + 1));

  return NextResponse.json({
    updatedAt: now,
    players: ranked,
  });
}
