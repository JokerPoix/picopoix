#!/usr/bin/env bash
set +x
unset MAILER_DSN
# shellcheck source=scripts/common.sh
source "$(dirname "$0")/common.sh"

[[ $EUID == 0 && -f .env.production && ! -L .env.production && -f $release ]] ||
  die "Utiliser root sur une installation initialisée."
if grep -q 'MAILER_DSN' "$release"; then die "Vérifier state/current.env."; fi

case "$*" in
  configure)
    python3 -I - <<'PY'
import getpass, os, re, tempfile, warnings
from pathlib import Path
from urllib.parse import quote

warnings.simplefilter("error", getpass.GetPassWarning)
env = Path(".env.production")
data = env.read_bytes()
try:
    password = getpass.getpass("Mot de passe OVH : ")
    if not password or password != getpass.getpass("Confirmation : "):
        raise SystemExit("Mot de passe vide ou confirmation incorrecte.")
    dsn = "smtps://contact%40picopoix.fr:" + quote(password, safe="") + "@smtp.mail.ovh.net:465"
except (EOFError, getpass.GetPassWarning, UnicodeError):
    raise SystemExit("Saisie impossible. Utiliser un terminal SSH interactif UTF-8.")
data = re.sub(rb"(?m)^[ \t]*(?:export[ \t]+)?MAILER_DSN[ \t]*=.*(?:\n|$)", b"", data)
with tempfile.NamedTemporaryFile(dir=".", delete=False) as tmp:
    try:
        if data and not data.endswith(b"\n"):
            data += b"\n"
        tmp.write(data + b"MAILER_DSN=" + dsn.encode("ascii") + b"\n")
        tmp.flush()
        os.replace(tmp.name, env)
    finally:
        Path(tmp.name).unlink(missing_ok=True)
PY
    echo "Configuration enregistrée. Exécuter apply pour l'activer."
    exit 0 ;;
  apply|check|test) ;;
  *) die "Utilisation : bash scripts/smtp.sh configure|apply|check|test" ;;
esac

grep -Eq '^MAILER_DSN=smtps://contact%40picopoix\.fr:[A-Za-z0-9._~%-]+@smtp\.mail\.ovh\.net:465$' .env.production ||
  die "Exécuter configure au préalable."
grep -q 'MAILER_DSN:' compose.prod.yaml || die "Mettre à jour compose.prod.yaml."
if [[ $1 == apply ]]; then
  dc config --quiet >/dev/null 2>&1 || die "Configuration Compose invalide."
  dc up -d --no-deps --pull never --force-recreate --wait --wait-timeout 150 backend
fi

# Vérifier la valeur réellement reçue sans l'écrire sur le terminal.
# shellcheck disable=SC2016
sed -n 's/^MAILER_DSN=//p' .env.production | sha256sum |
  dc exec -T backend php -r '
    require "vendor/autoload.php";
    $dsn = getenv("MAILER_DSN");
    if (!hash_equals(hash("sha256", $dsn."\n"), substr(fgets(STDIN), 0, 64))) exit(1);
    $smtp = Symfony\Component\Mailer\Transport::fromDsn($dsn);
    if ($argv[1] === "check") {
        $smtp->start();
        $smtp->stop();
    }
  ' "$1" >/dev/null 2>&1 || die "Vérification $1 en échec. Contrôler la version, le DSN et, pour check, TLS et les identifiants OVH."

case "$1" in
  apply) echo "DSN transmis au backend et reconnu par Symfony Mailer." ;;
  check) echo "Session SMTPS ouverte et fermée sans envoi." ;;
  test)
    dc exec -T backend php bin/console mailer:test contact@picopoix.fr \
      --from=contact@picopoix.fr --subject="Test SMTP PicoPoix" --env=prod --no-debug \
      >/dev/null 2>&1 || die "Échec de l'envoi de test."
    echo "Message accepté par le transport. Vérifier la boîte de réception." ;;
esac
