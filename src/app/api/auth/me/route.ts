import { NextResponse } from "next/server";
import { nowUnix } from "@/lib/growth";
import { snapshotToPublicPlayer } from "@/lib/playerSnapshot";
import { readSnapshotCookie } from "@/lib/playerSnapshotServer";

/** Prefer snapshot cookie — no Redis. */
export async function GET() {
  const snap = await readSnapshotCookie();
  if (!snap) {
    return NextResponse.json({ player: null }, { status: 401 });
  }
  return NextResponse.json({ player: snapshotToPublicPlayer(snap, nowUnix()) });
}
