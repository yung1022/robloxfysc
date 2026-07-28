import { cookies } from "next/headers";
import {
  SNAPSHOT_COOKIE,
  SNAPSHOT_DAYS,
  decodeSnapshot,
  encodeSnapshot,
  type PlayerSnapshot,
} from "./playerSnapshot";

export async function readSnapshotCookie(): Promise<PlayerSnapshot | null> {
  const jar = await cookies();
  return decodeSnapshot(jar.get(SNAPSHOT_COOKIE)?.value);
}

export async function writeSnapshotCookie(snap: PlayerSnapshot): Promise<void> {
  const jar = await cookies();
  jar.set(SNAPSHOT_COOKIE, encodeSnapshot(snap), {
    httpOnly: false, // client reads this to calculate live subs/views offline
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SNAPSHOT_DAYS * 24 * 60 * 60,
  });
}

export async function clearSnapshotCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SNAPSHOT_COOKIE, "", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
