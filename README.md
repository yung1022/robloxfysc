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

```bash
npm test
npm run build
```

## Permanent hosting (recommended)

Temporary tunnels (`trycloudflare.com`) die when the machine stops. For a **stable public URL**, deploy with the included Render Blueprint:

1. Go to [Render Dashboard → New → Blueprint](https://dashboard.render.com/select-repo?type=blueprint)
2. Connect the `robloxfysc` GitHub repo (uses `render.yaml` + `Dockerfile`)
3. Render gives you a permanent URL like `https://fysc.onrender.com`
4. (Optional) In the Render service → **Deploy Hook**, copy the URL and add it as a GitHub repo secret named `RENDER_DEPLOY_HOOK`  
   Then every push to `main` auto-deploys via `.github/workflows/ci-deploy.yml`

Player data is stored on a Render persistent disk at `/app/data`.

### Docker (any VPS / Railway / Fly)

```bash
docker build -t fysc .
docker run -p 3000:3000 -v fysc-data:/app/data fysc
```

## Temporary public tunnel (dev only)

```bash
npm run build
npm run public
```
