#!/usr/bin/env bash
# Test isolé avec les images déjà construites. Aucun port public, DNS ni certificat.
set -Eeuo pipefail
cd "$(dirname "$0")/.."
: "${FRONTEND_IMAGE:?}"
: "${BACKEND_IMAGE:?}"
COMPOSE_PROJECT_NAME="picopoix-test-$(date +%s)-$$"
export COMPOSE_PROJECT_NAME
tmp=$(mktemp -d)
mkdir -p "$tmp/docker/umami"
cp -R scripts compose.prod.yaml compose.smoke.yaml "$tmp/"
cp -R docker/caddy "$tmp/docker/"
cp docker/umami/setup.mjs "$tmp/docker/umami/"
cd "$tmp"
compose() {
  docker compose -p "$COMPOSE_PROJECT_NAME" -f compose.prod.yaml -f compose.smoke.yaml --env-file .env.production "$@"
}
clean() {
  local result=$?
  if [[ -f .env.production ]]; then
    if (( result != 0 )); then compose logs --tail 8 frontend backend caddy || true; fi
    compose down -v || echo "Nettoyer le projet de test $COMPOSE_PROJECT_NAME" >&2
    rm -f -- .env.production state/umami/admin-password.txt
  fi
}
trap clean EXIT
bash scripts/init.sh
before=$(sha256sum .env.production state/umami/site.env)
bash scripts/init.sh
[[ $before == "$(sha256sum .env.production state/umami/site.env)" ]]
UMAMI_READY=0 compose up -d --wait --wait-timeout 160
locked=$(compose port caddy 80)
[[ $locked == 127.0.0.1:* ]]
curl -fsS --retry 4 --retry-connrefused -o body -H 'Host: picopoix.test' "http://$locked/"
status=$(curl -sS -o body -w '%{http_code}' -H 'Host: stats.picopoix.test' "http://$locked/api/heartbeat")
[[ $status == 503 ]]
compose up -d --wait --wait-timeout 160
address=$(compose port caddy 80)
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' $(compose ps -q)
[[ $address == 127.0.0.1:* ]]
url="http://$address"
curl -fsS --retry 4 --retry-connrefused -H 'Host: picopoix.test' "$url/" | grep PicoPoix >/dev/null
curl -fsS -H 'Host: picopoix.test' "$url/api/health" | grep picopoix-backend >/dev/null
curl -fsS -H 'Host: picopoix.test' "$url/pico.svg" | grep '<svg' >/dev/null
admin=$(curl -sS -H 'Host: picopoix.test' -o body -w '%{redirect_url}' "$url/admin")
[[ ${admin%/} == https://stats.picopoix.fr ]]
www=$(curl -sS -H 'Host: www.picopoix.test' -o body -w '%{redirect_url}' "$url/test")
[[ $www == https://picopoix.fr/test ]]
status=$(curl -sS -H 'Host: stats.picopoix.test' -o body -w '%{http_code}' "$url/api/websites")
[[ $status == 401 ]]
status=$(curl -sS -H 'Host: picopoix.test' -o body -w '%{http_code}' "$url/api/absent")
[[ $status == 404 ]]
if grep -q 'X-Debug-Exception\|Stack Trace\|Symfony Exception' body; then exit 1; fi
[[ ! -e /etc/picopoix/restic.env ]] || { echo "Test réservé à un hôte sans configuration Restic." >&2; exit 1; }
if bash scripts/backup.sh >backup.log 2>&1; then exit 1; fi
grep -q 'Copie distante absente' backup.log
sleep 1
bash scripts/backup.sh --local
dumps=(backups/*.dump)
[[ ${#dumps[@]} == 2 ]]
bash scripts/restore.sh "${dumps[0]}"
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' $(compose ps -q)
for service in caddy frontend backend umami-db umami; do
  printf '%s — pic mémoire en octets : ' "$service"
  compose exec -T "$service" sh -c 'cat /sys/fs/cgroup/memory.peak 2>/dev/null || echo indisponible'
done
printf 'corrupt' >>"${dumps[0]}"
if LC_ALL=C bash scripts/restore.sh "${dumps[0]}" >integrity.log 2>&1; then exit 1; fi
grep -q 'FAILED' integrity.log
echo "Archive corrompue refusée."
echo "Tests de production réussis."
