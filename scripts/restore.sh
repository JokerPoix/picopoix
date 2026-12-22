#!/usr/bin/env bash
# shellcheck source=scripts/common.sh
source "$(dirname "$0")/common.sh"

archive=${1:-}
[[ $archive =~ ^backups/umami-[0-9]{8}T[0-9]{6}Z\.dump$ && -f $archive ]] || die "Usage : restore.sh backups/umami-AAAAMMJJTHHMMSSZ.dump"
expected=$(cut -d' ' -f1 "$archive.sha256")
[[ $expected =~ ^[0-9a-f]{64}$ ]] || die "Empreinte invalide."
printf '%s  %s\n' "$expected" "$archive" | sha256sum --check
target="umami_restore_$(date -u +%Y%m%d%H%M%S)"
dc exec -T umami-db pg_restore --list <"$archive" >/dev/null
dc exec -T umami-db createdb -U umami -T template0 "$target"
dc exec -T umami-db pg_restore -U umami --single-transaction --no-owner --no-acl -d "$target" <"$archive"
check_site "$target"
echo "Restauration terminée dans $target. Base active inchangée."
