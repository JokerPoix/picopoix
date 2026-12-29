# Contact PicoPoix

La page TanStack Start `/contact` envoie du JSON à `POST /api/contact` sur la même origine. Vite relaie cette route vers Symfony en développement et Caddy en production. Le serveur Node isolé ne remplace pas le proxy de production. Les paramètres du formulaire ne sont pas transmis à Umami.

## Configuration privée OVHcloud

- Vérifier l’offre, la région et le nom du serveur SMTP sortant dans le compte OVHcloud. Pour un [MX Plan Europe](https://docs.ovhcloud.com/en/guides/web-cloud/email-and-collaborative-solutions/mx-plan/email-generalities), le serveur est généralement `smtp.mail.ovh.net` sur le port 465 avec TLS implicite. Adapter le serveur à l’offre réelle.
- Utiliser une boîte authentifiée autorisée à envoyer depuis `contact@picopoix.fr`. Cette adresse est aussi le destinataire fixe. Le visiteur figure seulement dans Reply-To et le corps du message.
- Définir `MAILER_DSN` uniquement côté serveur dans le fichier privé `.env.production` lu par Docker Compose. Utiliser le schéma `smtps`, l’identifiant complet et le mot de passe de la boîte encodés séparément pour une URL, puis le serveur et son port. Préserver la vérification du certificat. Ne jamais afficher la valeur, l’ajouter au dépôt ou utiliser un préfixe VITE.
- Vérifier la sortie TCP vers le serveur SMTP depuis le backend et les réglages SPF, DKIM et DMARC du domaine. Une modification de l’environnement du service nécessite de recréer le conteneur backend lors d’un déploiement autorisé.
- Hors tests, sans configuration SMTPS, Symfony renvoie 503. Le formulaire conserve les champs en cas d’échec. La confirmation signifie que le transport a accepté le message, sans garantie de livraison dans la boîte.

## Vérification sans envoi réel

`docker compose exec -T backend php bin/phpunit` utilise le transport nul imposé en environnement test. `docker compose exec -T -w /workspace/apps/frontend frontend pnpm test:a11y` intercepte les soumissions de la recette Contact dans Playwright. Ne pas utiliser une boîte réelle pour ces tests.

Limite de cinq tentatives par adresse sur quinze minutes dans le cache Symfony du conteneur. Caddy remplace X-Real-IP par l’adresse de son pair direct. Si un autre proxy est placé devant lui, revoir cette identification avant activation. La limite est locale à cette instance et peut être réinitialisée lors de sa recréation. Le corps est limité à 12 Kio. Les origines acceptées sont https://picopoix.fr et, hors production, les adresses locales du frontend sur le port 3000.

## Activation SMTP OVH sur le VPS

Confirmer l’offre et le serveur dans l’espace client OVHcloud. Pour MX Plan Europe, utiliser smtp.mail.ovh.net en TLS implicite sur 465. La boîte contact@picopoix.fr sert à l’authentification, à l’expédition et à la réception. Seul Reply-To contient l’adresse validée du prospect.

### Première installation après accord de déploiement

GitHub Actions met à jour les images. Il faut aussi installer les fichiers d’exploitation de la même révision validée. Depuis PowerShell à la racine du dépôt, relever les trois empreintes et transférer uniquement ces fichiers.

```powershell
$Vps = Read-Host "IPv4 du VPS"
$Key = "$env:USERPROFILE\.ssh\picopoix_prod"
Get-FileHash compose.prod.yaml, docker/caddy/Caddyfile, scripts/smtp.sh
scp -o IdentitiesOnly=yes -i "$Key" compose.prod.yaml docker/caddy/Caddyfile scripts/smtp.sh "deploy@${Vps}:"
ssh -t -o IdentitiesOnly=yes -i "$Key" "deploy@$Vps"
```

Sur le VPS, ouvrir un shell administrateur. Comparer les empreintes des copies protégées avec celles du poste local et arrêter en cas d’écart. Vérifier les adaptations locales de Compose et Caddy avant remplacement. Ne jamais remplacer .env.production par le modèle.

```bash
sudo -i
cd /opt/picopoix
stage=$(mktemp -d)
install -m 600 /home/deploy/{compose.prod.yaml,Caddyfile,smtp.sh} "$stage/"
sha256sum "$stage"/*
```

Avant la mise en service du formulaire, charger explicitement le nouveau Caddyfile pour imposer la limite de taille et remplacer X-Real-IP. La recréation de Caddy peut interrompre brièvement le site.

```bash
install -m 600 "$stage/compose.prod.yaml" compose.prod.yaml
install -m 644 "$stage/Caddyfile" docker/caddy/Caddyfile
install -m 700 "$stage/smtp.sh" scripts/smtp.sh
(
  source scripts/common.sh
  dc config --quiet
  dc up -d --no-deps --force-recreate --pull never --wait caddy
)
```

Attendre la réussite du déploiement des images Contact avec Symfony Mailer et PassEnv MAILER_DSN dans Apache. Vérifier la disponibilité de Python 3 sur le VPS.

### Activation ou rotation du mot de passe

Depuis /opt/picopoix en root, sans enregistrement de session ni traçage shell, exécuter chaque commande après réussite de la précédente.

```bash
bash scripts/smtp.sh configure
bash scripts/smtp.sh apply
bash scripts/smtp.sh check
```

La saisie masquée avec confirmation encode les caractères réservés et remplace atomiquement /opt/picopoix/.env.production en mode 600. L’encodage URL est réversible. Limiter les droits root, Docker et l’accès aux sauvegardes. Éviter les sorties de docker inspect, printenv, docker compose config sans --quiet et les traces SMTP.

apply recrée uniquement le backend avec les images de state/current.env et compare la valeur du conteneur à celle du fichier. check ouvre une session SMTP avec Symfony Mailer depuis ce conteneur, puis la ferme sans message. En cas d’échec, vérifier le serveur associé à l’offre, le port sortant, TLS et la saisie. Ne pas désactiver la vérification du certificat.

Pour un envoi réel unique uniquement après autorisation, utiliser `bash scripts/smtp.sh test`. Vérifier ensuite la réception et les indésirables. Cette commande teste le transport indépendamment du formulaire.

Le déploiement conserve .env.production. Ne pas définir MAILER_DSN dans le shell de déploiement ou dans state/current.env qui auraient priorité. Le transport synchrone ne requiert aucun worker Messenger. Après un retour à une ancienne image, vérifier que celle-ci contient toujours la fonctionnalité Contact.
