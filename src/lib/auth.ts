import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { withDb, createPlayer, readDb, isRealPlayer } from "./db";
import type { Player, Session } from "./types";
import { nowUnix } from "./growth";
import { playerToSnapshot } from "./playerSnapshot";
import { clearSnapshotCookie, writeSnapshotCookie } from "./playerSnapshotServer";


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
  const db = await readDb();
  const found = db.players.find(
    (p) => isRealPlayer(p) && p.username.toLowerCase() === username.toLowerCase()
  );
  if (!found || !found.passwordHash) {
    throw new Error("Invalid username or password");
  }
  const ok = await bcrypt.compare(password, found.passwordHash);
  if (!ok) {
    throw new Error("Invalid username or password");
  }
  return found;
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

  const player = await withDb((db) => {
    db.sessions = db.sessions.filter((s) => s.expiresAt > now && s.playerId !== playerId);
    db.sessions.push(session);
    return db.players.find((p) => p.id === playerId && isRealPlayer(p)) ?? null;
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });

  if (player) {
    await writeSnapshotCookie(playerToSnapshot(player, now));
  }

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
  await clearSnapshotCookie();
}

/** Read-only auth resolve (1 Redis GET). Writes only if an expired session needs cleanup. */
export async function getCurrentPlayer(): Promise<Player | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const now = nowUnix();
  const db = await readDb();
  const session = db.sessions.find((s) => s.token === token);

  if (!session) return null;

  if (session.expiresAt < now) {
    await withDb((store) => {
      store.sessions = store.sessions.filter((s) => s.token !== token);
    });
    return null;
  }

  const player = db.players.find((p) => p.id === session.playerId);
  return player && isRealPlayer(player) ? player : null;
}
