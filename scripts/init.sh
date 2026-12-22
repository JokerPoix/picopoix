#!/usr/bin/env bash
# shellcheck source=scripts/common.sh
source "$(dirname "$0")/common.sh"
mkdir -p state/umami backups
if [[ ! -e .env.production ]]; then
  [[ ! -e state/umami/initialized ]] || die "Restaurer les secrets de cette installation."
  openssl rand -hex 32 >/dev/null
  (
    set -o noclobber
    for name in APP_SECRET UMAMI_DB_PASSWORD UMAMI_APP_SECRET UMAMI_2FA_KEY; do
      value=$(openssl rand -hex 32)
      printf '%s=%s\n' "$name" "$value"
    done
    printf 'UMAMI_DATABASE=umami\nUMAMI_READY=0\n'
  ) >.env.production
fi
dc config --quiet
if [[ -f state/umami/site.env ]]; then
  dc up -d --wait --wait-timeout 120 umami-db
  check_site "$(database)"
fi
dc up -d --wait --wait-timeout 240 umami
if [[ ! -f state/umami/site.env ]]; then
  if [[ ! -f state/umami/admin-password.txt ]]; then
    openssl rand -hex 24 >state/umami/admin-password.txt
  fi
  # Le runner Linux doit pouvoir relire les fichiers créés en mode 0600.
  dc run --rm --no-deps --user "$(id -u):$(id -g)" umami-setup
fi
check_site "$(database)"
sed -i 's/^UMAMI_READY=0$/UMAMI_READY=1/' .env.production
echo "Reporter cette valeur publique dans la variable GitHub UMAMI_WEBSITE_ID"
grep '^VITE_UMAMI_WEBSITE_ID=' state/umami/site.env
