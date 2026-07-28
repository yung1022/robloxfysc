import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { Redis } from "@upstash/redis";
import type { Database, Player } from "./types";
import { nowUnix } from "./growth";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");
/** Single Redis key holding the whole game database. */
export const DB_KEY = "fysc:db";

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

function firstEnv(...keys: string[]): string | undefined {
  for (const key of keys) {
    const value = process.env[key]?.trim();
    if (value) return value;
  }
  return undefined;
}

function redisUrl(): string | undefined {
  return firstEnv(
    "UPSTASH_REDIS_REST_URL",
    "KV_REST_API_URL",
    "REDIS_URL",
    "UPSTASH_REDIS_URL"
  );
}

function redisToken(): string | undefined {
  return firstEnv(
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_TOKEN",
    "UPSTASH_REDIS_TOKEN"
  );
}

/** Which Redis-related env vars are present (values never exposed). */
export function redisEnvStatus(): Record<string, boolean> {
  const keys = [
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_URL",
    "KV_REST_API_TOKEN",
    "REDIS_URL",
    "UPSTASH_REDIS_URL",
    "UPSTASH_REDIS_TOKEN",
  ];
  return Object.fromEntries(keys.map((key) => [key, Boolean(process.env[key]?.trim())]));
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
    // Prefer official fromEnv when the standard Upstash vars exist.
    if (
      process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    ) {
      redisClient = Redis.fromEnv();
    } else {
      const url = redisUrl();
      const token = redisToken();
      if (!url || !token) {
        throw new Error(
          "Redis env vars missing. In Vercel: Storage → your Upstash store → Connect Project → enable Production → Redeploy."
        );
      }
      redisClient = new Redis({ url, token });
    }
  }
  return redisClient;
}

/**
 * ensureDb / writeDb use Redis GET/SET on one key (`fysc:db`) when configured.
 * Locally, without Redis env vars, they fall back to data/db.json.
 */
async function ensureDb(): Promise<Database> {
  if (usingRedis()) {
    const stored = await getRedis().get<Database>(DB_KEY);
    if (!stored) {
      const db = emptyDb();
      await getRedis().set(DB_KEY, db);
      return db;
    }
    return sanitize(stored);
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Redis env vars are not available on this deployment. Connect Upstash to Production and Redeploy. Check /api/health."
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

async function writeDb(db: Database): Promise<void> {
  const clean = sanitize(db);
  if (usingRedis()) {
    await getRedis().set(DB_KEY, clean);
    return;
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Redis env vars are not available on this deployment. Connect Upstash to Production and Redeploy. Check /api/health."
    );
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(clean, null, 2), "utf8");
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
