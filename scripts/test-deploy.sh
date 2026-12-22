#!/usr/bin/env bash
# Simule les réponses de Docker et du site sans accès à GHCR ni au VPS.
set -Eeuo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
mkdir -p "$tmp"/{scripts,state/umami}
cp scripts/{common,deploy,check-release}.sh "$tmp/scripts/"
cd "$tmp"
(
  git() {
    case "$1" in
      ls-files) return 0 ;;
      --no-optional-locks) printf '%s' "${changes:-}"; return "${failure:-0}" ;;
      rev-parse) echo test-commit ;;
      *) return 1 ;;
    esac
  }
  export -f git
  [[ $(bash scripts/check-release.sh) == test-commit ]]
  if changes='?? example' bash scripts/check-release.sh; then exit 1; fi
  if failure=128 bash scripts/check-release.sh; then exit 1; fi
)
site=11aaaaaa-0000-4000-8000-000000000000
printf 'VITE_UMAMI_WEBSITE_ID=%s\n' "$site" >state/umami/site.env
printf 'UMAMI_DATABASE=umami\nUMAMI_READY=1\n' >.env.production

docker() {
  local file=""
  if [[ -f offline ]]; then
    case " $* " in
      *" umami "*|*" umami-db "*|*" exec "*) return 1 ;;
      *" pull "*) echo "$*" >>pulls; return 1 ;;
      *" up "*) [[ $* == *"--pull never"* ]] || return 1 ;;
      *" image inspect "*)
        echo "$3" >>inspected
        [[ ! -f missing || $3 != *frontend* ]]
        return ;;
    esac
  fi
  while (( $# )); do
    case "$1" in
      --env-file) shift; file=$1 ;;
      exec) echo 1 ;;
      up) if [[ $* == *frontend* ]]; then cp "$file" active; fi ;;
      stop) echo stopped >active ;;
    esac
    shift
  done
}
curl() {
  if grep -q '^RELEASE_SHA=ccc' active; then return 22; fi
  case "${*: -1}" in
    https://www.picopoix.fr/) echo https://picopoix.fr/ ;;
    */admin) echo https://stats.picopoix.fr/ ;;
    */api/heartbeat) [[ ! -f offline ]] || return 22; echo 200 ;;
    */api/health) echo '{"status":"ok","service":"picopoix-backend"}' ;;
    */) echo PicoPoix ;;
    *) return 22 ;;
  esac
}
sleep() { :; }
timeout() {
  [[ $1 == -k && $2 == 10s && $3 == 240s ]] || return 1
  shift 3
  "$@"
}
export -f docker curl sleep timeout
for name in umami umami_restore_123; do
  (source scripts/common.sh; validate_database "$name")
done
for name in '' umami_restore_ umami_restore_abc; do
  if (source scripts/common.sh; validate_database "$name"); then exit 1; fi
done
publish() {
  local sha digest
  sha=$(printf '%040d' 0 | tr 0 "$1")
  digest=sha256:$(printf '%064d' 0 | tr 0 "$1")
  bash scripts/deploy.sh --stdin <<<"$sha $digest $digest ${2:-$site}"
}
if bash scripts/deploy.sh --stdin <<<"invalid"; then exit 1; fi
if publish a 00000000-0000-4000-8000-000000000000; then exit 1; fi
if publish c; then exit 1; fi
[[ ! -e state/current.env && $(cat active) == stopped ]]
publish a
publish b
publish b
grep -q '^RELEASE_SHA=aaa' state/previous.env
if publish c; then exit 1; fi
grep -q '^RELEASE_SHA=bbb' active
cmp active state/current.env
touch offline
mv state/umami/site.env state/umami/site.disabled
touch missing
if bash scripts/deploy.sh --rollback; then exit 1; fi
grep -q ' pull frontend$' pulls
cmp active state/current.env
mv missing available
bash scripts/deploy.sh --rollback 2>secondary.log
[[ $(wc -l <pulls) == 1 ]]
for service in frontend backend; do
  grep -Fxq "$(sed -n "s/^${service^^}_IMAGE=//p" state/current.env)" inspected
done
grep -q 'Umami indisponible' secondary.log
if grep -q 'redirection' secondary.log; then exit 1; fi
grep -q '^RELEASE_SHA=aaa' active
cmp active state/current.env
grep -q '^RELEASE_SHA=bbb' state/previous.env
echo "Déploiement simulé et retours arrière vérifiés."
