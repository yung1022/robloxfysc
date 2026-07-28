import { NextResponse } from "next/server";
import { isRealPlayer, readDb, usingRedis } from "@/lib/db";
import { calculateSubs, nowUnix, toPublicPlayer } from "@/lib/growth";
import type { PublicPlayer } from "@/lib/types";
import { Redis } from "@upstash/redis";

const CACHE_KEY = "fysc:leaderboard:cache";
const CACHE_TTL_SEC = 60;

type BoardPayload = {
  updatedAt: number;
  players: PublicPlayer[];
  source: "db" | "cache";
};

let memoryCache: { expiresAt: number; payload: BoardPayload } | null = null;

function redisClient(): Redis | null {
  if (!usingRedis()) return null;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

async function buildBoard(now: number): Promise<BoardPayload> {
  const db = await readDb();
  const ranked = db.players
    .filter(isRealPlayer)
    .map((player) => ({ player, liveSubs: calculateSubs(player, now) }))
    .sort((a, b) => b.liveSubs - a.liveSubs)
    .slice(0, 50)
    .map((entry, index) => toPublicPlayer(entry.player, now, index + 1));

  return { updatedAt: now, players: ranked, source: "db" };
}

/**
 * Leaderboard DB read at most once per minute (shared cache).
 * Clients should also poll only every 60s and calculate live subs locally.
 */
export async function GET() {
  const now = nowUnix();

  if (memoryCache && memoryCache.expiresAt > now) {
    return NextResponse.json({
      ...memoryCache.payload,
      source: "cache",
      cacheExpiresAt: memoryCache.expiresAt,
    });
  }

  const redis = redisClient();
  if (redis) {
    try {
      const cached = await redis.get<BoardPayload>(CACHE_KEY);
      if (cached?.players && cached.updatedAt && now - cached.updatedAt < CACHE_TTL_SEC) {
        memoryCache = {
          expiresAt: cached.updatedAt + CACHE_TTL_SEC,
          payload: cached,
        };
        return NextResponse.json({
          ...cached,
          source: "cache",
          cacheExpiresAt: cached.updatedAt + CACHE_TTL_SEC,
        });
      }
    } catch {
      // fall through to fresh build
    }
  }

  const payload = await buildBoard(now);
  memoryCache = { expiresAt: now + CACHE_TTL_SEC, payload };

  if (redis) {
    try {
      await redis.set(CACHE_KEY, payload, { ex: CACHE_TTL_SEC });
    } catch {
      // ignore cache write failures
    }
  }

  return NextResponse.json({
    ...payload,
    cacheExpiresAt: now + CACHE_TTL_SEC,
  });
}
