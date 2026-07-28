# FYSC — Find Your Sub Count

YouTube growth simulator with sign-in, dashboard stats/commands, Unix-time growth math, and an MDM-style Top 50 leaderboard (5 rows × 10 columns).

## Features

1. **Sign in / Register** — create a channel account and log back in
2. **Dashboard**
   - Stats viewer: live subscribers, views, and growth
   - Commands: Post Video, Post Shorts, Go Live (each grants growth)
3. **Growth logic**
   - Live subs = `subs + growth * (nowUnix - gainGrowthTime)`
   - When you gain growth, calculated subs are locked in, growth is added, and `gainGrowthTime` is set to the current Unix time
4. **Leaderboard** — Top 50 in **5 rows × 10 columns**, filled **top → bottom, then left → right** (only real signed-up users)

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without KV env vars, data is stored in `data/db.json`.

```bash
npm test
npm run build
```

## Deploy on Vercel + KV (permanent)

1. Push this repo and import it at [vercel.com/new](https://vercel.com/new)
2. In the Vercel project → **Storage** → **Create Database** → **KV**
3. Click **Connect to Project** (adds `KV_REST_API_URL` + `KV_REST_API_TOKEN`)
4. Redeploy

FYSC stores the whole game DB under the KV key `fysc:db`.  
Locally you can copy `.env.example` → `.env.local` and paste the same KV values to share the production DB.

## Other permanent hosts

### Render Blueprint

1. [Render → New → Blueprint](https://dashboard.render.com/select-repo?type=blueprint)
2. Select this repo (`render.yaml` + `Dockerfile`)
3. Optional: set GitHub secret `RENDER_DEPLOY_HOOK` for auto-deploys from `.github/workflows/ci-deploy.yml`

### Docker

```bash
docker build -t fysc .
docker run -p 3000:3000 -v fysc-data:/app/data fysc
```

## Temporary public tunnel (dev only)

```bash
npm run build
npm run public
```
