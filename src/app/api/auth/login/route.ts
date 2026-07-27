import { NextResponse } from "next/server";
import { createSession, loginUser } from "@/lib/auth";
import { toPublicPlayer } from "@/lib/growth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    const player = await loginUser(username, password);
    await createSession(player.id);

    return NextResponse.json({ player: toPublicPlayer(player) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
