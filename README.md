# FYSC — Find Your Sub Count

YouTube growth simulator with sign-in, dashboard stats/commands, Unix-time growth math, and an MDM-style Top 50 leaderboard (5 rows × 10 columns).

## Features

1. **Sign in / Register**
2. **Dashboard** — live subs/views/growth + Post Video / Shorts / Live
3. **Growth logic** — on upload, add `growth * (1 - 0.99999^(0.2 * (now - lastUpload)))` subscribers, then add growth and reset last-upload time; views keep the existing linear settle + bonus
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

Production is currently broken for sign-up until Redis is connected (`ENOENT mkdir /var/task/data`).

Vercel KV was discontinued — use **Upstash Redis**:

1. Open your project on [vercel.com](https://vercel.com) → **Storage**
2. **Create Database** → **Upstash Redis** → create & **Connect** to this project  
   (injects `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`)
3. **Deployments → Redeploy** the latest production deployment  
   (or merge this PR so production gets the Redis-backed code)
4. Visit `/api/health` — should show `"storage":"upstash-redis"` and `"ok":true`
5. Register a channel — data now persists forever on Redis

Optional local use of the same DB:

```bash
npx vercel env pull .env.local
npm run dev
```

## Other hosts

### Render

[New → Blueprint](https://dashboard.render.com/select-repo?type=blueprint) using `render.yaml` + `Dockerfile` (persistent disk at `/app/data`).

### Docker

```bash
docker build -t fysc .
docker run -p 3000:3000 -v fysc-data:/app/data fysc
```
