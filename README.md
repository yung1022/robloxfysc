# FYSC — Find Your Sub Count

YouTube growth simulator with sign-in, dashboard stats/commands, Unix-time growth math, and an MDM-style Top 50 leaderboard (5 rows × 10 columns).

## Features

1. **Sign in / Register**
2. **Dashboard** — live subs/views/growth + Post Video / Shorts / Live
3. **Growth logic** — `subs + growth * (nowUnix - gainGrowthTime)`; gaining growth settles subs and resets the timestamp
4. **Leaderboard** — Top 50 as **5 rows × 10 columns**, top→bottom then left→right (real users only)

## Run locally

```bash
npm install
npm run dev
```

Without Redis env vars, data uses `data/db.json`.

```bash
npm test
npm run build
```

Check storage mode: [http://localhost:3000/api/health](http://localhost:3000/api/health)

## Finish Vercel hosting (required)

Live check: open [`/api/health`](https://robloxfysc.vercel.app/api/health).

If you see `"storage":"local-file"` / `"redisConfigured":false`, Redis env vars are **not on that deployment** yet — connecting the store alone is not enough.

### Fix (most common)

1. Vercel → your project → **Storage** → open the Upstash Redis store  
2. Make sure it is **connected to this project** and enabled for **Production**  
3. **Deployments → Redeploy** the latest Production deploy (required so env vars are injected)  
4. Reload `/api/health` — expect:

```json
{ "ok": true, "storage": "upstash-redis", "redisConfigured": true, "key": "fysc:db" }
```

5. Register a channel — data is stored with Redis `GET`/`SET` on key `fysc:db`

The app already uses one-key Redis storage in `src/lib/db.ts` (`ensureDb` / `writeDb`). The old file error happens only when Redis env vars are missing and it falls back to disk.

## Other hosts

### Render

[New → Blueprint](https://dashboard.render.com/select-repo?type=blueprint) using `render.yaml` + `Dockerfile` (persistent disk at `/app/data`).

### Docker

```bash
docker build -t fysc .
docker run -p 3000:3000 -v fysc-data:/app/data fysc
```
