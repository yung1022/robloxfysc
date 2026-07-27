import { NextResponse } from "next/server";
import { getCurrentPlayer } from "@/lib/auth";
import { toPublicPlayer } from "@/lib/growth";

export async function GET() {
  const player = await getCurrentPlayer();
  if (!player) {
    return NextResponse.json({ player: null }, { status: 401 });
  }
  return NextResponse.json({ player: toPublicPlayer(player) });
}
