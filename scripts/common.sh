#!/usr/bin/env bash
# Chargé par les commandes d’administration, depuis le répertoire de production.
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

die() { echo "$*" >&2; exit 1; }

# Les sauvegardes, restaurations et bascules ne doivent pas se chevaucher.
exec 9>.production.lock
flock -w 120 9 || die "Une autre opération est en cours."

release=state/current.env
dc() {
  local args=(--env-file .env.production)
  if [[ -f $release ]]; then args+=(--env-file "$release"); fi
  local prefix=()
  if [[ $1 == pull ]]; then prefix=(timeout -k 10s 240s); fi
  "${prefix[@]}" docker compose -f compose.prod.yaml "${args[@]}" "$@"
}

validate_database() {
  [[ $1 =~ ^umami(_restore_[0-9]+)?$ ]] || die "Nom de base invalide."
}

database() {
  local db
  db=$(sed -n 's/^UMAMI_DATABASE=//p' .env.production)
  validate_database "$db"
  echo "$db"
}

check_site() {
  local id found
  validate_database "$1"
  id=$(sed -n 's/^VITE_UMAMI_WEBSITE_ID=//p' state/umami/site.env)
  [[ $id =~ ^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$ ]] || die "Identifiant Umami invalide."
  found=$(dc exec -T umami-db psql -X -U umami -d "$1" -v ON_ERROR_STOP=1 -Atc \
    "SELECT 1 FROM website WHERE website_id='$id' AND domain='picopoix.fr' AND deleted_at IS NULL")
  [[ $found == 1 ]] || die "Le site PicoPoix est absent de la base $1. Vérifier la restauration."
}
