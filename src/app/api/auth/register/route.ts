import { NextResponse } from "next/server";
import { createSession, registerUser } from "@/lib/auth";
import { toPublicPlayer } from "@/lib/growth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");
    const channelName = String(body.channelName ?? username).trim();

    const player = await registerUser(username, password, channelName);
    await createSession(player.id);

    return NextResponse.json({ player: toPublicPlayer(player) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Registration failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
