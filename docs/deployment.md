# Mettre PicoPoix en ligne sur picopoix.fr

La cible est un seul VPS Ubuntu 24.04 x86-64 avec Docker Engine, Compose 2.24.7 ou plus récent et un compte `deploy` autorisé à utiliser `sudo`. GitHub Actions compile les deux images et les publie dans GitHub Container Registry (GHCR). Caddy gère les certificats. La première publication sert la page d’attente actuelle.

**Laisser la variable GitHub `PRODUCTION_ENABLED` absente ou à `false` pendant la préparation.** Les commandes de ce guide s’exécutent à la racine du dépôt sous PowerShell ou dans la session SSH indiquée. Ne jamais copier les secrets du poste de développement sur le VPS.

## 1. Préparer les fichiers de production

Sur un checkout propre, lancer `bash scripts/check-release.sh` (Git Bash sous Windows) et vérifier que le SHA correspond à la révision validée. Une fois les fichiers relus, intégrés dans `main` et les contrôles GitHub réussis, ouvrir PowerShell. Saisir l’IPv4 réelle du VPS. Conserver cette fenêtre pour la suite.

```powershell
$Vps = Read-Host "IPv4 du VPS"
$Key = "$env:USERPROFILE\.ssh\picopoix_prod"
$Tar = "$env:TEMP\picopoix-infra.tar"
git fetch origin main
git log -1 --oneline origin/main
git archive --format=tar -o "$Tar" origin/main compose.prod.yaml docker/caddy docker/systemd docker/umami/setup.mjs scripts .env.production.example
if ($LASTEXITCODE -ne 0) { throw "Échec de la création de l’archive" }
Get-FileHash -Algorithm SHA256 "$Tar"
scp -i "$Key" "$Tar" "deploy@${Vps}:picopoix-infra.tar"
ssh -i "$Key" "deploy@$Vps"
```

Dans la session SSH `deploy`, vérifier que les ports 80 et 443 sont libres et que le pare-feu permet SSH, HTTP et HTTPS. Avec cette configuration, seul Caddy publie des ports Docker. Vérifier également l’accès réseau chez l’hébergeur.

```bash
sudo docker compose version
sudo ufw status verbose
sudo ss -lntp
sudo install -m 0600 -o root -g root ~/picopoix-infra.tar /root/picopoix-infra.tar
sudo sha256sum /root/picopoix-infra.tar
```

Comparer les deux empreintes SHA-256 avant de poursuivre. En cas de différence, interrompre l’installation. Le répertoire et les scripts exécutés avec `sudo` doivent rester sous le contrôle de root.

```bash
sudo install -d -o root -g root -m 0750 /opt/picopoix
sudo tar --no-same-owner -xf /root/picopoix-infra.tar -C /opt/picopoix
sudo bash /opt/picopoix/scripts/init.sh
```

L’initialisation démarre PostgreSQL et Umami sur le réseau Docker privé. Elle génère les secrets, change le mot de passe par défaut, crée le site `picopoix.fr` et affiche `VITE_UMAMI_WEBSITE_ID=...`. Conserver seulement la valeur après le signe égal pour GitHub. Une nouvelle exécution vérifie le site existant sans renouveler ses secrets.

Transférer le mot de passe initial de `/opt/picopoix/state/umami/admin-password.txt` dans un gestionnaire de mots de passe depuis un terminal privé. Garder `.env.production` et `state/` accessibles uniquement à root. En cas de perte de ces fichiers, consulter la [procédure de restauration](backups.md) avant de démarrer la pile.

## 2. Autoriser la lecture des images

Les [images GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry) peuvent être privées même avec un dépôt public. Pour des images privées, créer un jeton GitHub personnel classique limité à `read:packages` sur un compte ayant accès aux deux paquets. Dans la session SSH `deploy`, saisir le jeton à l’invite masquée.

```bash
sudo -v
read -rsp 'Jeton GHCR en lecture seule ' token
echo
printf '%s' "$token" | sudo -H docker login ghcr.io -u JokerPoix --password-stdin
unset token
```

Le client Docker de root conserve cet accès. Prévoir le renouvellement du jeton avant son expiration. Pour des images publiques, la lecture anonyme suffit. GitHub Actions utilise son propre `GITHUB_TOKEN` pour publier.

## 3. Créer une clé réservée à GitHub Actions

Dans une seconde fenêtre PowerShell, générer une **nouvelle** clé hors du dépôt, sans phrase secrète pour l’exécution automatique. Ne jamais écraser une clé existante. Utiliser la clé personnelle uniquement pour envoyer la partie publique de la nouvelle clé.

```powershell
$Vps = Read-Host "IPv4 du VPS"
$Key = "$env:USERPROFILE\.ssh\picopoix_prod"
$Ci = "$env:USERPROFILE\.ssh\picopoix-actions"
if (Test-Path -LiteralPath $Ci) { throw "Clé déjà présente" }
ssh-keygen -t ed25519 -f "$Ci" -C "picopoix-actions"
ssh-keygen -lf "$Ci.pub"
scp -i "$Key" "$Ci.pub" "deploy@${Vps}:picopoix-actions.pub"
```

Sur le VPS, en tant que `deploy`, comparer l’empreinte publique avec celle du poste. Ouvrir le fichier de règles avec `visudo`.

```bash
ssh-keygen -lf ~/picopoix-actions.pub
sudo visudo -f /etc/sudoers.d/picopoix
```

Ajouter uniquement la ligne suivante, enregistrer puis quitter.

```text
deploy ALL=(root) NOPASSWD: /bin/bash /opt/picopoix/scripts/deploy.sh --stdin
```

Vérifier la syntaxe et ajouter la clé **une seule fois**. La [commande forcée OpenSSH](https://man.openbsd.org/sshd.8#AUTHORIZED_KEYS_FILE_FORMAT) limite cette clé à la demande de déploiement. Conserver la ligne existante de la clé personnelle pour l’administration.

```bash
sudo visudo -c
umask 077
read -r type key comment < ~/picopoix-actions.pub
if [[ $type == ssh-ed25519 && -n $key ]] && ! grep -Fq "$key" ~/.ssh/authorized_keys; then
  printf '\nrestrict,command="sudo -n /bin/bash /opt/picopoix/scripts/deploy.sh --stdin" ssh-ed25519 %s picopoix-actions\n' "$key" >> ~/.ssh/authorized_keys
fi
chmod 600 ~/.ssh/authorized_keys
```

Pour obtenir la clé d’hôte du serveur, utiliser la console de l’hébergeur ou une connexion SSH déjà authentifiée et vérifiée. Remplacer `IP_DU_VPS` par la même adresse que `PROD_HOST`.

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
awk '{print "IP_DU_VPS", $1, $2}' /etc/ssh/ssh_host_ed25519_key.pub
```

## 4. Configurer GitHub et les sauvegardes

Dans les paramètres de [JokerPoix/picopoix](https://github.com/JokerPoix/picopoix/settings), protéger `main` et exiger le succès de `checks` et de `rehearsal`. Créer l’[environnement GitHub](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) `production` et limiter ses branches de déploiement à `main`. Contrôler particulièrement les modifications de `.github/workflows/`, des Dockerfiles et des scripts.

| Emplacement | Nom | Valeur |
| --- | --- | --- |
| Environnement `production`, secret | `PROD_HOST` | IPv4 du VPS, sans protocole ni nom d’utilisateur |
| Environnement `production`, secret | `PROD_KNOWN_HOSTS` | Ligne complète `IP_DU_VPS ssh-ed25519 AAAA…` vérifiée ci-dessus |
| Environnement `production`, secret | `PROD_SSH_KEY` | Contenu multiligne de `picopoix-actions` avec les lignes BEGIN et END, jamais la clé personnelle |
| Dépôt, Secrets and variables → Actions → Variables | `UMAMI_WEBSITE_ID` | UUID public produit à l’étape 1 |
| Même emplacement | `PRODUCTION_ENABLED` | `false` jusqu’à la bascule |

La variable `UMAMI_WEBSITE_ID` est lue lors de la compilation. L’origine `https://stats.picopoix.fr` est fixée dans l’image du frontend. Aucun mot de passe ne doit être transmis via `VITE_*`.

Installer le [minuteur de sauvegarde et la copie chiffrée hors VPS](backups.md). Tester une restauration avant d’accueillir les premières visites.

## 5. Basculer les DNS et lancer la production

Avant toute modification DNS, vérifier sur le SHA exact de main que les jobs `checks` et `rehearsal` sont verts avec la publication désactivée. Le second construit les images avec un UUID fictif et vérifie la pile et la restauration sans publier. Examiner les relevés mémoire. Si le SHA change, refaire cette vérification.

Sauvegarder la zone existante et vérifier que les serveurs DNS actifs sont ceux d’OVHcloud. Dans la [zone DNS OVHcloud](https://docs.ovhcloud.com/fr/guides/web-cloud/domains/dns-zone-edit) de `picopoix.fr`, modifier les entrées web concernées uniquement.

| Sous-domaine | Type | Cible |
| --- | --- | --- |
| Champ vide (racine) | A | IPv4 du VPS |
| `www` | CNAME | `picopoix.fr.` |
| `stats` | A | IPv4 du VPS |

Un CNAME est exclusif sur son nom. Si `www` porte déjà d’autres enregistrements à conserver, utiliser un A vers le VPS à la place du CNAME. Corriger les anciens A et AAAA qui pointent ailleurs. Publier un AAAA uniquement si l’IPv6 du VPS fonctionne sur 80 et 443. Conserver les entrées de messagerie, de vérification et les autres sous-domaines. Pendant la première bascule, le site peut être indisponible jusqu’à la fin du déploiement.

```powershell
foreach ($Name in "picopoix.fr","www.picopoix.fr","stats.picopoix.fr") {
  Resolve-DnsName $Name -Type A
  Resolve-DnsName $Name -Type AAAA
}
```

Une fois les adresses correctes, passer `PRODUCTION_ENABLED` à `true` puis lancer **Actions → PicoPoix CI → Run workflow → main**. La variable seule ne déclenche aucune publication. Les prochains push sur `main` suivront ce même parcours. Les demandes de fusion et autres branches exécutent aussi la répétition sans publication.

La CI vérifie les applications, construit les images et teste la pile sur un port local temporaire. Elle publie les images par commit, vérifie que `main` n’a pas avancé et transmet au VPS le commit, les deux empreintes et l’identifiant du site. [Caddy obtient et renouvelle les certificats](https://caddyserver.com/docs/automatic-https). Les sondes HTTPS du serveur ciblent la boucle locale avec vérification du certificat. Vérifier aussi depuis le poste Windows.

```powershell
curl.exe -fsS https://picopoix.fr/api/health
curl.exe -sS -D - -o NUL https://www.picopoix.fr/
curl.exe -sS -D - -o NUL https://picopoix.fr/admin
curl.exe -fsS https://stats.picopoix.fr/api/heartbeat
```

Attendre un statut `ok` pour `picopoix-backend` et des redirections vers le domaine principal puis vers Umami. Se connecter via `/admin` avec le compte `admin`, changer le mot de passe initial et activer la double authentification. Après vérification du nouvel accès, supprimer le fichier du mot de passe initial devenu inutile. Vérifier en navigation privée que le chargement de l’accueil ne déclenche aucun appel navigateur à Umami. Contrôler le compteur de pages vues après le changement de minute et tester les exclusions sur une instance isolée. Voir [les règles de conservation](umami.md#conservation).

## 6. Exploiter et revenir en arrière

Dans la session SSH `deploy`, cette commande demande un retour à la version précédente. Elle ne modifie pas les données Umami.

```bash
sudo bash /opt/picopoix/scripts/deploy.sh --rollback
```

Le script conserve `state/current.env` et `state/previous.env`. Si le démarrage ou les sondes du site échouent, il tente automatiquement de redémarrer les images précédentes. Au tout premier échec, il arrête la partie publique. Les opérations de sauvegarde, de restauration et de déploiement se partagent un verrou. Le retour manuel réutilise les images locales et contacte GHCR pour les images manquantes uniquement. Il nécessite le fichier de configuration Compose et ses secrets, mais aucune connexion à PostgreSQL ou Umami. Les contrôles HTTPS de www, /admin et des statistiques signalent les anomalies dans les journaux sans annuler une activation réussie. Le téléchargement est limité à quatre minutes et le job de déploiement à 35 minutes.

En cas d’incident, suspendre les prochains déploiements avec `PRODUCTION_ENABLED=false` et examiner le workflow puis les journaux. Dans un shell administrateur sur le VPS, après `sudo -i`, utiliser les commandes suivantes.

```bash
cd /opt/picopoix
release=state/current.env
test -s "$release" || release=state/candidate.env
docker compose -f compose.prod.yaml --env-file .env.production --env-file "$release" ps -a
docker compose -f compose.prod.yaml --env-file .env.production --env-file "$release" logs --tail 60 caddy frontend backend umami
```

Pour une erreur de certificat, vérifier les DNS, les ports et les journaux Caddy. Corriger la cause sur `main` avant de réactiver les déploiements. Ne pas partager les journaux bruts s’ils contiennent des données sensibles.

**Les mises à jour automatiques concernent les deux images applicatives.** Pour modifier Compose, Caddy, les scripts ou les unités systemd, suspendre la publication, sauvegarder et reprendre le transfert contrôlé de l’étape 1. Conserver `.env.production`, `state/`, `backups/` et les volumes. Réinstaller les unités modifiées puis redémarrer Caddy si sa configuration a changé. Tester à nouveau les quatre URL. Ne jamais utiliser `docker compose down -v` sur le VPS.

## Vérifier la pile sans publier

Sur une machine de développement Linux équipée de Docker, Bash, curl, OpenSSL et flock, lancer les commandes suivantes depuis le dépôt. La simulation du retour arrière utilise des réponses fictives. Le second test crée ses propres services, réseaux et volumes, effectue une restauration réelle et détruit uniquement les volumes de test. Il utilise HTTP sur un port aléatoire de la boucle locale.

```bash
bash scripts/test-deploy.sh
export FRONTEND_IMAGE=picopoix-smoke-frontend:local
export BACKEND_IMAGE=picopoix-smoke-backend:local
docker build --build-arg VITE_UMAMI_WEBSITE_ID=11111111-1111-4111-8111-111111111111 -t "$FRONTEND_IMAGE" -f docker/node/Dockerfile.prod .
docker build -t "$BACKEND_IMAGE" -f docker/php/Dockerfile.prod .
bash scripts/test-production.sh
```

En cas d’erreur DNS intermittente sur `frontend` ou `umami`, contrôler `docker compose version`. [Compose 2.24.6 présente un problème connu avec les services sur plusieurs réseaux](https://github.com/docker/compose/issues/11563). Mettre à jour le plugin avant de modifier les réseaux.
