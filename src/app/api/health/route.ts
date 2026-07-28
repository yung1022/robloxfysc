import { NextResponse } from "next/server";
import { storageMode, usingRedis } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const mode = storageMode();
  const ready = usingRedis() || !process.env.VERCEL;

  return NextResponse.json({
    ok: ready,
    storage: mode,
    vercel: Boolean(process.env.VERCEL),
    message: ready
      ? mode === "upstash-redis"
        ? "Using Upstash Redis (Vercel Marketplace)."
        : "Using local data/db.json."
      : "Connect Upstash Redis in Vercel Storage, then redeploy.",
  }, { status: ready ? 200 : 503 });
}
