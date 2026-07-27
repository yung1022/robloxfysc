# FYSC — Find Your Sub Count

YouTube growth simulator with sign-in, dashboard stats/commands, Unix-time growth math, and an MDM-style Top 50 leaderboard.

## Features

1. **Sign in / Register** — create a channel account and log back in
2. **Dashboard**
   - Stats viewer: live subscribers, views, and growth
   - Commands: Post Video, Post Shorts, Go Live (each grants growth)
3. **Growth logic**
   - Live subs = `subs + growth * (nowUnix - gainGrowthTime)`
   - When you gain growth, calculated subs are locked in, growth is added, and `gainGrowthTime` is set to the current Unix time
4. **Leaderboard** — MDM-style live Top 50 with ticking counters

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

## Public / global access

Expose the production server through Cloudflare’s global network:

```bash
npm run build
chmod +x scripts/public.sh
./scripts/public.sh
```

The script starts FYSC on port 3000 (if needed) and prints a public `https://*.trycloudflare.com` URL that anyone can open.
