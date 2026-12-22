#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")/.."
[[ $SITE_ID =~ ^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$ ]]
docker build --pull --build-arg VITE_UMAMI_WEBSITE_ID="$SITE_ID" -t "$FRONTEND_IMAGE" -f docker/node/Dockerfile.prod .
docker build --pull -t "$BACKEND_IMAGE" -f docker/php/Dockerfile.prod .
bash scripts/test-production.sh
