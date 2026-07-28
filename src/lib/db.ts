import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { Redis } from "@upstash/redis";
import type { Database, Player } from "./types";
import { nowUnix } from "./growth";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
const KV_KEY = "fysc:db";

let writeQueue: Promise<void> = Promise.resolve();
let redisClient: Redis | null = null;

/** Real signed-up accounts only (bots have empty passwordHash). */
export function isRealPlayer(player: Player): boolean {
  return Boolean(player.passwordHash);
}

function emptyDb(): Database {
  return { players: [], sessions: [] };
}

function sanitize(db: Database): Database {
  const realPlayers = (db.players ?? []).filter(isRealPlayer);
  const realIds = new Set(realPlayers.map((p) => p.id));
  return {
    players: realPlayers,
    sessions: (db.sessions ?? []).filter((s) => realIds.has(s.playerId)),
  };
}

function redisUrl(): string | undefined {
  return process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
}

function redisToken(): string | undefined {
  return process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
}

/** Upstash Redis via Vercel Marketplace (replaces discontinued Vercel KV). */
export function usingRedis(): boolean {
  return Boolean(redisUrl() && redisToken());
}

export function storageMode(): "upstash-redis" | "local-file" {
  return usingRedis() ? "upstash-redis" : "local-file";
}

function getRedis(): Redis {
  if (!redisClient) {
    const url = redisUrl();
    const token = redisToken();
    if (!url || !token) {
      throw new Error(
        "Redis is not configured. In Vercel: Storage → Create → Upstash Redis → Connect project."
      );
    }
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

async function readFromRedis(): Promise<Database> {
  const stored = await getRedis().get<Database>(KV_KEY);
  if (!stored) {
    const db = emptyDb();
    await getRedis().set(KV_KEY, db);
    return db;
  }
  return sanitize(stored);
}

async function writeToRedis(db: Database): Promise<void> {
  await getRedis().set(KV_KEY, sanitize(db));
}

async function readFromFile(): Promise<Database> {
  // Vercel serverless has a read-only filesystem — refuse file mode there.
  if (process.env.VERCEL) {
    throw new Error(
      "File database cannot run on Vercel. Connect Upstash Redis: Project → Storage → Create Database → Upstash Redis → Connect."
    );
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return sanitize(JSON.parse(raw) as Database);
  } catch {
    const db = emptyDb();
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
    return db;
  }
}

async function writeToFile(db: Database): Promise<void> {
  if (process.env.VERCEL) {
    throw new Error(
      "File database cannot run on Vercel. Connect Upstash Redis in the Vercel Storage tab."
    );
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(sanitize(db), null, 2), "utf8");
}

async function ensureDb(): Promise<Database> {
  return usingRedis() ? readFromRedis() : readFromFile();
}

async function writeDb(db: Database): Promise<void> {
  if (usingRedis()) {
    await writeToRedis(db);
  } else {
    await writeToFile(db);
  }
}

export async function withDb<T>(fn: (db: Database) => Promise<T> | T): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await ensureDb();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export async function readDb(): Promise<Database> {
  return ensureDb();
}

export async function createPlayer(
  username: string,
  password: string,
  channelName: string
): Promise<Player> {
  return withDb(async (db) => {
    const existing = db.players.find(
      (p) => p.username.toLowerCase() === username.toLowerCase()
    );
    if (existing) {
      throw new Error("Username already taken");
    }

    const now = nowUnix();
    const player: Player = {
      id: randomUUID(),
      username: username.trim(),
      passwordHash: await bcrypt.hash(password, 10),
      channelName: channelName.trim() || username.trim(),
      subs: 0,
      views: 0,
      growth: 0.001,
      gainGrowthTime: now,
      createdAt: now,
      lastCommandAt: { video: 0, shorts: 0, live: 0 },
    };

    db.players.push(player);
    return player;
  });
}

export async function findPlayerByUsername(username: string): Promise<Player | undefined> {
  const db = await readDb();
  return db.players.find(
    (p) => isRealPlayer(p) && p.username.toLowerCase() === username.toLowerCase()
  );
}

export async function findPlayerById(id: string): Promise<Player | undefined> {
  const db = await readDb();
  const player = db.players.find((p) => p.id === id);
  return player && isRealPlayer(player) ? player : undefined;
}

export async function updatePlayer(
  id: string,
  updater: (player: Player) => Player
): Promise<Player> {
  return withDb((db) => {
    const index = db.players.findIndex((p) => p.id === id && isRealPlayer(p));
    if (index === -1) throw new Error("Player not found");
    const updated = updater(db.players[index]);
    db.players[index] = updated;
    return updated;
  });
}
