#!/usr/bin/env bash
# shellcheck source=scripts/common.sh
source "$(dirname "$0")/common.sh"

db=$(database)
check_site "$db"
mkdir -p backups
archive="backups/umami-$(date -u +%Y%m%dT%H%M%SZ).dump"
[[ ! -e $archive ]] || die "Une sauvegarde existe déjà à cet instant."
dc exec -T umami-db pg_dump -U umami -d "$db" -Fc --no-owner --no-acl >"$archive.partial"
dc exec -T umami-db pg_restore --list <"$archive.partial" >/dev/null
mv "$archive.partial" "$archive"
sha256sum "$archive" >"$archive.sha256"
echo "Sauvegarde locale : $archive"

if [[ ${1:-} == --local ]]; then
  echo "Sauvegarde locale demandée."
elif [[ -f /etc/picopoix/restic.env ]]; then
  set -a
  # shellcheck disable=SC1091
  source /etc/picopoix/restic.env
  set +a
  files=("$archive" "$archive.sha256" .env.production state/umami/site.env state/umami/initialized)
  for version in "$release" state/previous.env; do
    if [[ -f $version ]]; then files+=("$version"); fi
  done
  restic backup --tag picopoix "${files[@]/#/$PWD/}"
  restic forget --tag picopoix --group-by host,tags --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune
else
  die "Copie distante absente. Configurer /etc/picopoix/restic.env ou demander --local."
fi
# Purger seulement les anciens fichiers produits par ce script après succès.
find backups -maxdepth 1 -type f -regextype posix-extended \
  -regex 'backups/umami-[0-9]{8}T[0-9]{6}Z\.dump(\.sha256|\.partial)?' -mtime +7 -delete
