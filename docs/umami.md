# Backoffice Umami de PicoPoix

Pour `stats.picopoix.fr`, suivre le [guide de production](deployment.md). Le VPS génère ses propres secrets et son propre identifiant de site.

## Ouvrir les statistiques locales

1. Démarrer les services avec `docker compose --profile analytics up -d`.
2. Ouvrir [le backoffice](http://127.0.0.1:3000/admin) ou [Umami directement](http://127.0.0.1:3001).
3. Utiliser le compte `admin`. Le mot de passe initial de cette installation locale se trouve dans `docker/umami/.local/admin-password.txt`. Ouvrir ce fichier dans l’éditeur sans le partager.
4. Choisir un mot de passe personnel dans Umami et l’enregistrer dans un gestionnaire de mots de passe. Le fichier initial ne sera plus valable après cette modification. Il pourra alors être supprimé. La clé de chiffrement nécessaire à la double authentification est déjà configurée.
5. Sélectionner **PicoPoix** puis la période à consulter. Consulter **Pages vues** pour `/`. Les visiteurs uniques, sessions, appareils et pays reflètent le serveur de collecte et ne décrivent pas les internautes.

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

Le serveur TanStack compte les réponses HTML 200 aux navigations GET vers `/`, rechargements compris. Les transitions internes sans requête HTML ne comptent pas. Certains robots peuvent compter. Les préchargements signalés, les appels API et les requêtes avec `DNT: 1` ou `Sec-GPC: 1` sont exclus.

Le navigateur ne contacte plus Umami. L’ancien choix local `picopoix.analytics.v1` n’est plus consulté. Le suivi individuel a été retiré pour tout le monde. Le compteur ne conserve qu’un entier en mémoire jusqu’au changement de minute ou jusqu’à 500 vues. Il envoie des événements identiques à [l’API par lots](https://docs.umami.is/docs/api/sending-stats) via l’origine HTTPS configurée en production. En développement avec une origine HTTP locale, il utilise le réseau Docker interne `audience`. La variable serveur `UMAMI_DISABLED=1` coupe les envois durant les tests des images et de la CI. Le domaine et l’agent utilisateur sont fixes. Aucun en-tête du visiteur, paramètre ou référent n’est transmis. Umami date les vues à la réception. Des vues peuvent être perdues lors d’un redémarrage ou d’une indisponibilité. Un démarrage local sans le profil analytics peut donc produire un avertissement si le site est configuré.

Le lien **Confidentialité** décrit cette mesure et les signaux d’opposition. Les anciens enregistrements collectés avec accord restent distincts par période. Consigner la date de bascule et ne plus exploiter les métriques individuelles pour la nouvelle période.

### Conservation

Le compteur en mémoire expire à chaque lot. Les vues dans PostgreSQL et les anciennes statistiques ne sont pas effacées par cette mise à jour. Fixer et documenter une durée de conservation avant mise en production, prévoir la purge périodique dans Umami et vérifier aussi les sauvegardes. Une revue mensuelle avec une cible de 12 mois pour les statistiques est proposée. Cette cible n’est pas appliquée automatiquement.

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
