#!/usr/bin/env bash
set -e

PORT=3002

# Start Neo4j if not already running
if ! docker ps --format '{{.Names}}' | grep -q memory-copilot-neo4j; then
  echo "=> Starting Neo4j..."
  docker compose up -d neo4j

  # Wait for Neo4j to be ready
  echo "=> Waiting for Neo4j to be ready..."
  for i in $(seq 1 30); do
    if docker exec memory-copilot-neo4j neo4j status 2>/dev/null | grep -q "running"; then
      # Also check bolt port
      if nc -z localhost 7687 2>/dev/null; then
        echo "=> Neo4j is ready"
        break
      fi
    fi
    if [ "$i" -eq 30 ]; then
      echo "=> Warning: Neo4j may not be fully ready yet, continuing..."
    fi
    sleep 1
  done
else
  echo "=> Neo4j already running"
fi

# Build
echo "=> Building..."
npm run build

# Start tunnel if not already running
if ! pgrep -f "cloudflared tunnel run" > /dev/null; then
  echo "=> Starting Cloudflare Tunnel..."
  cloudflared tunnel run hexis-dev &
  sleep 2
fi

echo "=> Starting on port $PORT (https://c0mpile.hexisdev.org)"
PORT=$PORT exec npm run start
