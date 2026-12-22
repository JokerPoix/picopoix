# Backoffice Umami de PicoPoix

Pour `stats.picopoix.fr`, suivre le [guide de production](deployment.md). Le VPS génère ses propres secrets et son propre identifiant de site.

## Ouvrir les statistiques locales

1. Démarrer les services avec `docker compose --profile analytics up -d`.
2. Ouvrir [le backoffice](http://127.0.0.1:3000/admin) ou [Umami directement](http://127.0.0.1:3001).
3. Utiliser le compte `admin`. Le mot de passe initial de cette installation locale se trouve dans `docker/umami/.local/admin-password.txt`. Ouvrir ce fichier dans l’éditeur sans le partager.
4. Choisir un mot de passe personnel dans Umami et l’enregistrer dans un gestionnaire de mots de passe. Le fichier initial ne sera plus valable après cette modification. Il pourra alors être supprimé. La clé de chiffrement nécessaire à la double authentification est déjà configurée.
5. Sélectionner **PicoPoix** puis la période à consulter. Le tableau de bord affiche notamment les visiteurs, les visites, les pages vues et les sites référents.

Le site créé est réservé au développement. Les visites de test peuvent apparaître dans ses statistiques.

## Première installation sur un nouveau poste

Vérifier que Docker Compose v2.24 ou plus récent est installé et que le port 3001 est libre. Utiliser ces commandes à la racine uniquement sur une nouvelle installation, avec un volume PostgreSQL vierge.

```sh
docker compose run --rm umami-setup init
docker compose up -d --wait umami
docker compose run --rm umami-setup provision
docker compose --profile analytics up -d --build
```

La première commande génère des secrets aléatoires. La deuxième démarre PostgreSQL et Umami. La troisième remplace le mot de passe d’installation d’Umami et crée le site PicoPoix. La dernière recharge le frontend avec l’origine et l’identifiant publics du site.

En cas d’erreur, examiner `docker compose --profile analytics ps` et `docker compose logs --tail 50 umami`. Les fichiers de configuration existants sont protégés contre l’écrasement. Si le volume contient déjà une base, conserver ses secrets d’origine.

## Confidentialité et fonctionnement

La page d’accueil affiche deux choix de même importance. Aucun appel de mesure ne part avant acceptation. Le refus et l’accord sont mémorisés pendant 180 jours dans le stockage local du navigateur. Le bouton **Mes choix de confidentialité** permet de modifier le choix. Si le stockage local est bloqué, le choix vaut uniquement pour la page en cours.

En cas d’accord, le navigateur envoie une vue de `/` à [l’API de collecte d’Umami](https://umami.is/docs/api/sending-stats). Le contenu comprend le domaine, le chemin, un titre fixe, l’identifiant du site et, si elle existe, l’origine du site référent externe. Les paramètres d’URL, les fragments, les cookies et les identifiants de compte sont exclus de cet envoi. Comme pour toute requête HTTP, le serveur reçoit aussi des informations réseau et des en-têtes du navigateur.

Seul l’accueil est actuellement mesuré. Les contrôles de disponibilité, les appels API et le backoffice sont exclus. En ajoutant des pages publiques, étendre explicitement la liste des chemins mesurés et ses tests dans `apps/frontend`. Retirer son accord bloque les envois suivants et laisse les visites déjà enregistrées dans les rapports.

## Données et déploiement

- Le dossier `docker/umami/.local/` est exclu de Git. Conserver les secrets de `db.env` et `umami.env` dans une sauvegarde protégée, en particulier la clé de double authentification. Le frontend ne reçoit que `site.env`.
- PostgreSQL conserve les données dans le volume `umami_data`. Pour arrêter tous les services sans effacer ce volume, utiliser `docker compose --profile analytics down`. L’option `-v` supprimerait aussi les volumes de données.
- Pour une mise en ligne, utiliser une instance Umami accessible en HTTPS, un site distinct pour le vrai domaine et une sauvegarde de la base. Ne pas publier les serveurs de développement. Définir les variables publiques suivantes **avant la compilation** du frontend, puis reconstruire le client et le serveur.

| Variable | Valeur |
| --- | --- |
| `VITE_UMAMI_URL` | Origine HTTPS de l’instance sans sous-chemin, par exemple `https://stats.example.org` |
| `VITE_UMAMI_WEBSITE_ID` | UUID affiché dans les paramètres du site créé dans Umami |

Les variables `VITE_*` sont publiques. Ne jamais y placer de mot de passe, de clé API ou de secret PostgreSQL. Sans configuration Umami, le site reste utilisable et la mesure est inactive.

La documentation officielle détaille [l’installation](https://umami.is/docs/install), [la configuration du serveur](https://umami.is/docs/environment-variables) et [l’authentification de l’API](https://umami.is/docs/api/authentication).
