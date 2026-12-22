# PicoPoix

Ce monorepo contient le site de PicoPoix dans `apps/frontend` et l’API métier Symfony dans `apps/backend`. Le site affiche une page d’attente et vérifie que l’API répond.

## Démarrer en local

Installer Docker avec Compose v2 et démarrer Docker Desktop sous Windows. Depuis la racine du dépôt, exécuter la commande suivante.

```sh
docker compose up -d --build
```

Le premier démarrage télécharge les images et les dépendances. Les services peuvent prendre quelques minutes pour être prêts. Aucun outil PHP ou Node n’est nécessaire sur la machine hôte.

| Adresse | Résultat attendu |
| --- | --- |
| [Site PicoPoix](http://127.0.0.1:3000/) | Page d’accueil avec l’indicateur « API en ligne » |
| [État via TanStack Start](http://127.0.0.1:3000/api/health) | Réponse JSON vérifiée par le frontend |
| [État direct de Symfony](http://127.0.0.1:8000/api/health) | `{"status":"ok","service":"picopoix-backend"}` |
| [Ancienne route Symfony](http://127.0.0.1:8000/home) | `{"service":"PicoPoix"}` |

Si l’indicateur affiche « API indisponible », ouvrir d’abord l’adresse directe de Symfony, puis celle de TanStack Start. Le bouton de l’indicateur relance la vérification. Pour suivre le démarrage ou diagnostiquer une erreur, utiliser `docker compose logs -f backend frontend`.

Pour arrêter les services et conserver les volumes de dépendances, utiliser `docker compose down`.

## Backoffice des visites

Le [backoffice PicoPoix](http://127.0.0.1:3000/admin) ouvre le tableau de bord privé d’Umami. L’instance et sa base PostgreSQL sont optionnelles. Pour les démarrer sur une installation déjà configurée, utiliser `docker compose --profile analytics up -d`. Pour tout arrêter, utiliser `docker compose --profile analytics down`.

Le [guide Umami](docs/umami.md) explique la première installation, la connexion et les choix de confidentialité. Sans configuration, le site fonctionne sans mesure d’audience et `/admin` renvoie un statut 503.

## Développer

Les commandes suivantes s’exécutent à la racine avec les deux services démarrés.

| Action | Commande |
| --- | --- |
| Lister les routes Symfony | `docker compose exec backend php bin/console debug:router` |
| Installer les dépendances PHP après une évolution du verrou | `docker compose exec backend composer install` |
| Réinstaller les dépendances Node verrouillées | `docker compose exec frontend pnpm install --frozen-lockfile` |
| Formater les sources frontend | `docker compose exec frontend pnpm format` |
| Vérifier les types | `docker compose exec frontend pnpm typecheck` |
| Lancer les tests PHP | `docker compose exec backend php bin/phpunit` |
| Lancer le lint, le contrôle du format, TypeScript et les tests unitaires | `docker compose exec frontend pnpm check` |
| Compiler le client et le serveur | `docker compose exec frontend pnpm build` |
| Tester le serveur **après compilation** avec Symfony démarré | `docker compose exec frontend pnpm test:integration` |

Pour une vérification complète des deux applications, exécuter les quatre dernières commandes dans l’ordre indiqué. Le test du refus de POST simule une erreur HTTP 405 attendue. Symfony peut l’écrire dans les journaux pendant une exécution réussie.

## Dépendances et configuration

- PHP 8.4 et Composer 2 sont fournis par `docker/php/Dockerfile`. Le service installe les dépendances si `vendor/autoload_runtime.php` est absent. Placer les réglages Symfony privés dans `apps/backend/.env.local`.
- Node 24 et pnpm 10 sont fournis par `docker/node/Dockerfile`. Le workspace inclut uniquement `apps/frontend`. Compose installe les dépendances avec le verrou à chaque démarrage du service frontend.
- Les fichiers du workspace à la racine sont montés en lecture seule dans le service frontend. Pour changer les dépendances avec Node 24 et la version de pnpm indiquée dans `package.json`, exécuter `pnpm --filter @picopoix/frontend add <paquet>` sur l’hôte, puis `docker compose restart frontend`. Conserver les changements de manifeste et de verrou ensemble.
- Le serveur TanStack Start lit `BACKEND_URL`. Compose fournit `http://backend:8000`. Hors Docker, le serveur utilise par défaut `http://127.0.0.1:8000`.
- Les fichiers de développement sont montés dans les conteneurs. Les répertoires `node_modules` restent dans des volumes Docker. Le suivi des fichiers par interrogation périodique est activé dans Docker pour les montages Windows.

## Intégration continue

Le [workflow GitHub Actions](.github/workflows/ci.yml) construit les images et vérifie les deux applications à chaque push et demande de fusion. Il contrôle aussi les dépendances avec `composer audit` et `pnpm audit` et simule le retour arrière.

Les serveurs PHP intégré et Vite sont destinés au développement local. Voir les [décisions d’architecture](docs/architecture.md) pour le chemin des requêtes, les responsabilités et les limites de la sonde.

## Production

Suivre le [guide de mise en ligne de picopoix.fr](docs/deployment.md) pour préparer le VPS, configurer GitHub et OVHcloud, sauvegarder Umami et revenir à la version précédente. La publication est désactivée par défaut. Une fois activée, elle s’exécute sur `main` après validation de la CI, sans préproduction.
