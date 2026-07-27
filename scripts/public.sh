#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3000}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -d node_modules ]]; then
  npm install
fi

if [[ ! -d .next ]]; then
  npm run build
fi

# Restart app server if needed
if ! curl -fsS "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
  echo "Starting FYSC on port ${PORT}..."
  npm run start -- -H 0.0.0.0 -p "$PORT" >/tmp/fysc-server.log 2>&1 &
  for _ in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
      break
    fi
    sleep 0.5
  done
fi

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "Installing cloudflared..."
  curl -fsSL -o /tmp/cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
  sudo dpkg -i /tmp/cloudflared.deb
fi

echo "Opening Cloudflare global tunnel..."
exec cloudflared tunnel --url "http://127.0.0.1:${PORT}" --no-autoupdate
