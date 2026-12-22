#!/usr/bin/env bash
# Vérification locale sans écriture de l’index ni accès au dépôt distant.
set -Eeuo pipefail
cd "$(dirname "$0")/.."
git ls-files --error-unmatch .github/workflows/{ci,deploy}.yml compose.{prod,smoke}.yaml \
  apps/frontend/src/routeTree.gen.ts apps/backend/composer.lock pnpm-lock.yaml \
  docker/{node,php}/Dockerfile.prod docker/caddy/Caddyfile scripts/{deploy,build-and-test,test-production}.sh >/dev/null
status=$(git --no-optional-locks status --porcelain --untracked-files=all)
if [[ -n $status ]]; then
  echo "Intégrer les changements et vérifier les fichiers non suivis avant publication." >&2
  exit 1
fi
git rev-parse --verify HEAD
