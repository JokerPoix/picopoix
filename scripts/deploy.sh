#!/usr/bin/env bash
# shellcheck source=scripts/common.sh
source "$(dirname "$0")/common.sh"

candidate=state/candidate.env
current=state/current.env
previous=state/previous.env
case "${1:-}" in
  --stdin)
    if [[ ! -s state/umami/site.env ]] || ! grep -qx 'UMAMI_READY=1' .env.production; then
      die "Initialiser Umami avant publication."
    fi
    # La clé CI ne peut proposer que deux digests GHCR et le SHA du commit.
    IFS=' ' read -r -t 10 sha front back website extra || die "Requête absente."
    exec </dev/null
    [[ -z $extra && $sha =~ ^[0-9a-f]{40}$ ]] || die "Commit invalide."
    for digest in "$front" "$back"; do
      [[ $digest =~ ^sha256:[0-9a-f]{64}$ ]] || die "Digest invalide."
    done
    if [[ ! $website =~ ^[0-9a-f-]{36}$ ]] || ! grep -Fxq "VITE_UMAMI_WEBSITE_ID=$website" state/umami/site.env; then
      die "Site Umami incorrect."
    fi
    printf 'RELEASE_SHA=%s\nFRONTEND_IMAGE=ghcr.io/jokerpoix/picopoix-frontend@%s\nBACKEND_IMAGE=ghcr.io/jokerpoix/picopoix-backend@%s\n' \
      "$sha" "$front" "$back" >"$candidate"
    ;;
  --rollback)
    [[ -s $previous ]] || die "Aucune version précédente."
    cp "$previous" "$candidate"
    ;;
  *) die "Usage : deploy.sh --stdin ou --rollback" ;;
esac

release=$candidate
dc config --quiet
if [[ $1 == --rollback ]]; then
  missing=()
  for service in frontend backend; do
    image=$(sed -n "s/^${service^^}_IMAGE=//p" "$candidate")
    [[ $image =~ ^ghcr\.io/jokerpoix/picopoix-${service}@sha256:[a-f0-9]{64}$ ]] || die "Image précédente invalide."
    docker image inspect "$image" >/dev/null 2>&1 || missing+=("$service")
  done
  if (( ${#missing[@]} )); then dc pull "${missing[@]}"; fi
else
  dc pull --policy missing frontend backend caddy umami-db umami
  dc up -d --pull never --wait --wait-timeout 120 umami-db
  check_site "$(database)"
  dc up -d --pull never --wait --wait-timeout 180 umami
fi

check_secondary() {
  local options=(--noproxy '*' -fsS --max-time 8 -o /dev/null
    --resolve www.picopoix.fr:443:127.0.0.1 --resolve picopoix.fr:443:127.0.0.1
    --resolve stats.picopoix.fr:443:127.0.0.1)
  local redirect
  redirect=$(curl "${options[@]}" -w '%{redirect_url}' https://www.picopoix.fr/) &&
    [[ $redirect == https://picopoix.fr/ ]] || echo "Alerte HTTPS : redirection www incorrecte." >&2
  redirect=$(curl "${options[@]}" -w '%{redirect_url}' https://picopoix.fr/admin) &&
    [[ ${redirect%/} == https://stats.picopoix.fr ]] || echo "Alerte HTTPS : redirection admin incorrecte." >&2
  curl "${options[@]}" -w '%{http_code}' https://stats.picopoix.fr/api/heartbeat |
    grep -qx 200 || echo "Alerte HTTPS : Umami indisponible." >&2
}

check_public() {
  local options=(--noproxy '*' -fsS --max-time 8 --resolve picopoix.fr:443:127.0.0.1)
  curl "${options[@]}" https://picopoix.fr/api/health | grep '"status":"ok"' >/dev/null &&
    curl "${options[@]}" https://picopoix.fr/ | grep 'PicoPoix' >/dev/null
}

activate() {
  dc up -d --pull never --wait --wait-timeout 150 backend frontend caddy || return 1
  for _ in {1..15}; do
    if check_public; then return 0; fi
    sleep 4
  done
  return 1
}

# Garder la version courante disponible pour le repli tant que le contrôle HTTPS échoue.
if ! activate; then
  echo "Échec de la mise en service." >&2
  if [[ -s $current ]]; then
    release=$current
    activate || die "Retour arrière en échec. Intervention nécessaire."
    echo "Version précédente rétablie." >&2
  else
    dc stop caddy frontend backend || true
    echo "Premier déploiement interrompu." >&2
  fi
  exit 1
fi

if [[ -s $current ]] && ! cmp -s "$current" "$candidate"; then
  cp "$current" state/previous.tmp
  mv state/previous.tmp "$previous"
fi
mv "$candidate" "$current"
grep '^RELEASE_SHA=' "$current"
check_secondary
