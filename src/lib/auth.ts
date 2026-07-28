import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { withDb, findPlayerByUsername, createPlayer } from "./db";
import type { Player, Session } from "./types";
import { nowUnix } from "./growth";

const COOKIE_NAME = "fysc_session";
const SESSION_DAYS = 14;

export async function registerUser(
  username: string,
  password: string,
  channelName: string
): Promise<Player> {
  if (!username || username.length < 3) {
    throw new Error("Username must be at least 3 characters");
  }
  if (!password || password.length < 4) {
    throw new Error("Password must be at least 4 characters");
  }
  return createPlayer(username, password, channelName);
}

export async function loginUser(username: string, password: string): Promise<Player> {
  const player = await findPlayerByUsername(username);
  if (!player || !player.passwordHash) {
    throw new Error("Invalid username or password");
  }
  const ok = await bcrypt.compare(password, player.passwordHash);
  if (!ok) {
    throw new Error("Invalid username or password");
  }
  return player;
}

export async function createSession(playerId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const now = nowUnix();
  const session: Session = {
    token,
    playerId,
    createdAt: now,
    expiresAt: now + SESSION_DAYS * 24 * 60 * 60,
  };

  await withDb((db) => {
    db.sessions = db.sessions.filter((s) => s.expiresAt > now && s.playerId !== playerId);
    db.sessions.push(session);
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });

  return token;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await withDb((db) => {
      db.sessions = db.sessions.filter((s) => s.token !== token);
    });
  }
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentPlayer(): Promise<Player | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const now = nowUnix();
  let playerId: string | null = null;

  await withDb((db) => {
    const session = db.sessions.find((s) => s.token === token);
    if (!session || session.expiresAt < now) {
      db.sessions = db.sessions.filter((s) => s.token !== token);
      playerId = null;
      return;
    }
    playerId = session.playerId;
  });

  if (!playerId) return null;

  const { findPlayerById } = await import("./db");
  return (await findPlayerById(playerId)) ?? null;
}
