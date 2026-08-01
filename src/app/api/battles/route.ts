import { NextResponse } from "next/server";
import { detectBattles } from "@/lib/battles";
import { isRealPlayer, readDb } from "@/lib/db";
import { nowUnix } from "@/lib/growth";

export async function GET() {
  const now = nowUnix();
  const db = await readDb();
  const battles = detectBattles(db.players.filter(isRealPlayer), now);

  return NextResponse.json({
    updatedAt: now,
    battles,
  });
}
