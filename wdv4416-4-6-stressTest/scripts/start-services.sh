#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_dir"

docker compose up -d mongodb
echo "Waiting for MongoDB..."

for attempt in {1..30}; do
  status="$(docker inspect --format '{{.State.Health.Status}}' wdv4416-stress-mongodb 2>/dev/null || true)"
  if [[ "$status" == "healthy" ]]; then
    echo "MongoDB is healthy on localhost:27017."
    echo "Start the API with: npm start"
    exit 0
  fi
  sleep 2
done

echo "MongoDB did not become healthy. Check: docker compose logs mongodb" >&2
exit 1
