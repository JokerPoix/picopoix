# Sauvegarde et reprise de PicoPoix

Les données persistantes de l’application sont actuellement les comptes, les sites et les visites Umami dans PostgreSQL 16. Symfony ne dispose pas encore de base métier. Les certificats Caddy restent dans un volume Docker et peuvent être réémis. Ajouter toute nouvelle base ou tout stockage de fichiers à la procédure avant sa mise en service.

Effectuer ces opérations dans une session `deploy` sur le VPS. Passer en administrateur pour lire les fichiers protégés.

```bash
sudo -i
cd /opt/picopoix
umask 077
```

## Programmer les sauvegardes

Après [l’initialisation d’Umami](deployment.md), tester une sauvegarde et la restauration dans une autre base.

```bash
bash scripts/backup.sh --local
ls -lh backups/
```

Remplacer le nom d’exemple par celui affiché. La commande vérifie l’empreinte, importe dans une nouvelle base et contrôle le domaine et l’identifiant du site. La base active reste intacte.

```bash
bash scripts/restore.sh backups/umami-20261222T031500Z.dump
```

Une fois le test validé, installer les unités.

```bash
install -m 0644 docker/systemd/picopoix-backup.{service,timer} /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now picopoix-backup.timer
systemctl list-timers picopoix-backup.timer
```

Le minuteur s’exécute chaque jour entre 03 h 15 et 03 h 25 UTC et rattrape une échéance manquée. Le script crée un [export PostgreSQL](https://www.postgresql.org/docs/16/app-pgdump.html) au format personnalisé et son empreinte SHA-256. Après succès, il purge les anciens fichiers de sauvegarde locaux âgés de plus de sept jours révolus. Les bases restaurées restent en place, y compris celles de test. Contrôler leur taille et leur nom avant tout nettoyage manuel.

## Conserver une copie chiffrée hors du VPS

Une copie locale seule est perdue avec le disque du VPS. Le script utilise restic dès que `/etc/picopoix/restic.env` existe. Prévoir un stockage indépendant, un dépôt dédié et des identifiants limités à cet emplacement. Conserver séparément le mot de passe restic, les accès au stockage, les clés SSH et les codes de récupération Umami.

Pour un nouveau dépôt, installer restic et générer un mot de passe unique. Si le dépôt existe déjà, rétablir son mot de passe d’origine.

```bash
apt-get update
apt-get install -y restic
install -d -m 0700 /etc/picopoix
( set -o noclobber; openssl rand -hex 32 > /etc/picopoix/restic.password )
sudoedit /etc/picopoix/restic.env
```

Exemple de configuration pour un [stockage compatible S3](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html). Remplacer chaque valeur d’exemple dans l’éditeur. Ce fichier est lu par Bash en tant que root.

```sh
RESTIC_REPOSITORY='s3:https://stockage.example.org/mon-bucket/picopoix'
RESTIC_PASSWORD_FILE='/etc/picopoix/restic.password'
AWS_ACCESS_KEY_ID='A_REMPLACER'
AWS_SECRET_ACCESS_KEY='A_REMPLACER'
```

```bash
chown root:root /etc/picopoix/restic.{env,password}
chmod 600 /etc/picopoix/restic.{env,password}
set -a
source /etc/picopoix/restic.env
set +a
restic init
```

Exécuter `restic init` uniquement pour un nouveau dépôt. Vérifier la première sauvegarde et les journaux du minuteur.

```bash
systemctl start picopoix-backup.service
journalctl -u picopoix-backup.service -n 30 --no-pager
restic snapshots --tag picopoix
restic check
```

Restic conserve l’export et son empreinte, `.env.production`, l’identifiant du site, le marqueur d’initialisation et les versions disponibles dans `state/`. Le mot de passe initial en clair est exclu. La rétention est de 7 sauvegardes quotidiennes, 4 hebdomadaires et 6 mensuelles par hôte. Surveiller les échecs du service et l’espace disponible. Aucune alerte externe n’est configurée.

Sans configuration Restic, le service conserve la copie locale et termine en erreur avant la purge. Seul `--local` autorise explicitement une sauvegarde locale seule.

## Récupérer après une perte du serveur

1. Désactiver les déploiements dans GitHub. Installer Docker et les fichiers d’infrastructure sur le nouveau serveur suivant le [guide](deployment.md), en s’arrêtant **avant** `scripts/init.sh`. Réinstaller restic et restaurer ses accès depuis le gestionnaire de mots de passe. Ne pas initialiser de nouveau dépôt.
2. En root dans `/opt/picopoix`, récupérer les fichiers dans un emplacement séparé. Pour un instant précis, remplacer `latest` par l’identifiant de la sauvegarde voulu.

```bash
umask 077
set -a
source /etc/picopoix/restic.env
set +a
restic snapshots --tag picopoix
reprise=$(mktemp -d)
restic restore latest --tag picopoix --target "$reprise"
source_backup="$reprise/opt/picopoix"
(cd "$source_backup" && sha256sum --check backups/*.sha256)
```

3. Sur une installation vierge uniquement, rétablir les secrets et démarrer PostgreSQL seul. Conserver la partie publique arrêtée jusqu’à validation de la base.

```bash
cp -an "$source_backup"/{.env.production,state,backups} ./
docker compose -f compose.prod.yaml --env-file .env.production up -d --wait umami-db
bash scripts/restore.sh backups/*.dump
```

4. Sélectionner la base restaurée selon la procédure ci-dessous. Reconfigurer les accès GHCR et SSH, vérifier la nouvelle clé d’hôte, les DNS et le minuteur. Reprendre le déploiement depuis GitHub et tester le site et le backoffice.

## Activer une base restaurée

Pour un retour à une ancienne sauvegarde sur le serveur existant, suspendre les déploiements, sauvegarder l’état actuel et exécuter `bash scripts/restore.sh` avec le fichier choisi. Pour une reprise sur un VPS neuf, utiliser la base créée à l’étape précédente.

Relever le nom de la base active et le nom exact `umami_restore_…` affiché par le script. Changer uniquement `UMAMI_DATABASE` dans `.env.production`. Prévoir une interruption du backoffice lors du changement de base. Les visites écrites depuis l’export resteront dans l’ancienne base.

```bash
grep '^UMAMI_DATABASE=' .env.production
sudoedit /opt/picopoix/.env.production
bash scripts/init.sh
docker compose -f compose.prod.yaml --env-file .env.production ps umami umami-db
```

Vérifier la connexion, les sites et la période des statistiques. Pour annuler, remettre l’ancien nom de base et relancer `bash scripts/init.sh`. Ne supprimer aucune base avant d’avoir validé la reprise et la sauvegarde suivante.
