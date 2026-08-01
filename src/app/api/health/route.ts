import { NextResponse } from "next/server";
import { DB_KEY, redisEnvStatus, storageMode, usingRedis } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const mode = storageMode();
  const redis = usingRedis();
  const onVercel = Boolean(process.env.VERCEL);
  const ready = redis || !onVercel;
  const env = redisEnvStatus();

  return NextResponse.json(
    {
      ok: ready,
      storage: mode,
      key: DB_KEY,
      vercel: onVercel,
      redisConfigured: redis,
      env,
      message: ready
        ? mode === "upstash-redis"
          ? `Using Upstash Redis GET/SET on key "${DB_KEY}".`
          : "Using local data/db.json (dev only)."
        : "Redis is connected in the dashboard but env vars are missing on this deployment. Open Storage → Upstash → ensure the store is linked to this project for Production, then Redeploy.",
      nextSteps: ready
        ? undefined
        : [
            "Vercel → Project → Storage → open your Upstash Redis store",
            "Confirm it is connected to this project",
            "Environments: enable Production (and Preview if you want)",
            "Deployments → … on latest → Redeploy (important: env vars apply on new deploys)",
            "Reload /api/health — redisConfigured should be true",
          ],
    },
    { status: ready ? 200 : 503 }
  );
}
