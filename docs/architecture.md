# Architecture de PicoPoix

## Responsabilités

| Emplacement | Responsabilité |
| --- | --- |
| `apps/frontend` | Rendu HTML et navigation avec TanStack Start, React, TypeScript strict et TanStack Router. TanStack Query gère les requêtes du navigateur. |
| `apps/backend` | Routes JSON et logique métier sous Symfony 7.4 LTS. Les règles de validation et d’autorisation des futures fonctionnalités seront appliquées ici. |
| `docker/` et `compose.yaml` | Images PHP et Node, réseau local, volumes et ports de développement. |
| `compose.prod.yaml`, `scripts/` et `.github/workflows/deploy.yml` | Déploiement sur un VPS, contrôles de disponibilité, sauvegarde et restauration. |

Le dépôt partage une configuration Docker et une intégration continue. Chaque écosystème possède son propre verrou de dépendances, `pnpm-lock.yaml` à la racine et `apps/backend/composer.lock` pour PHP. Les ressources du navigateur sont gérées dans `apps/frontend`.

## Chemin d’une requête

```text
Navigateur
  GET http://127.0.0.1:3000/
  └── TanStack Start rend la page en HTML
      └── Après hydratation, React interroge GET /api/health
          └── Route serveur de TanStack Start
              └── GET http://backend:8000/api/health
                  └── Symfony / HealthController
```

Le navigateur reste sur l’origine du site. Seul le serveur frontend utilise le nom Docker `backend`. La route `apps/frontend/src/routes/api/health.ts` appelle une destination fixe via `src/lib/health.server.ts`. Elle ne relaie ni cookies du navigateur ni en-têtes d’authentification. Les futures routes métier devront préciser leurs propres règles d’authentification et de transmission des données.

## Contrat de disponibilité

- Symfony accepte `GET /api/health` et répond en JSON avec `status: "ok"` et `service: "picopoix-backend"`. La sonde vérifie que Symfony sert une requête. Elle ne teste aucune base de données ni aucun service tiers.
- TanStack Start vérifie les deux champs et ne renvoie que ceux-ci. Si Symfony ne répond pas en trois secondes, renvoie une erreur HTTP ou produit une réponse inattendue, le serveur frontend répond en HTTP 503 avec `{"status":"unavailable"}`. Les réponses ne sont pas mises en cache par HTTP.
- L’accueil reste accessible pendant une panne de Symfony. L’indicateur est actualisé toutes les 30 secondes lorsque l’onglet est actif, ainsi que sur demande.

## Modifier les routes

Pour une nouvelle route frontend, ajouter un fichier sous `apps/frontend/src/routes`. TanStack Router régénère `src/routeTree.gen.ts` pendant le développement ou la compilation. Conserver ce fichier généré dans Git avec les changements de routes. Biome l’exclut du formatage et du lint.

Pour une nouvelle route backend, créer un contrôleur sous `apps/backend/src/Controller` avec un attribut `#[Route]` et ajouter un test fonctionnel sous `apps/backend/tests/Controller`. Les tests du contrat côté frontend se trouvent dans `apps/frontend/tests`.

## Limites de l’environnement local

Les ports 3000 et 8000 sont publiés sur la boucle locale IPv4. La compilation produit le client et le serveur dans `apps/frontend/dist`.

## Production sur un VPS

Le [guide de déploiement](deployment.md) décrit le passage en production. Caddy écoute sur les ports TCP 80 et 443. Il redirige `www.picopoix.fr` vers `picopoix.fr` et dessert trois destinations internes.

| Requête | Destination |
| --- | --- |
| `picopoix.fr/`, ressources statiques, `/admin` et `/api/health` | Node 24, Hono et TanStack Start. La sonde traverse également Symfony. |
| Autres requêtes vers `/api` et `/api/*` | Apache et Symfony en mode production sur le port interne 8080. |
| `stats.picopoix.fr` | Umami sur le réseau dédié. La collecte est publique et le tableau de bord demande une authentification. |

Seul Umami partage le réseau interne de PostgreSQL avec la base. Les images du site et de l’API sont compilées dans GitHub Actions. Le serveur reçoit leurs empreintes SHA-256 et conserve séparément les secrets, les sauvegardes et les références des deux dernières versions. Une courte interruption est possible au remplacement des conteneurs.

### Budget mémoire

Les plafonds provisoires totalisent 3 072 Mio pour les services permanents (Caddy 192, frontend 768, Symfony 512, PostgreSQL 640 et Umami 960). Le reste des 4 Go doit couvrir Ubuntu, Docker et les opérations ponctuelles. La CI relève la mémoire après démarrage et restauration et lit le pic de chaque conteneur si `memory.peak` est disponible. Avant ouverture, vérifier sous charge, pendant une sauvegarde et au redémarrage avec `docker stats`, `free -h` et les événements OOM. Ajuster les plafonds en cas de pression mémoire.

## Mesure d’audience

Le profil Compose `analytics` ajoute [Umami](umami.md) sur le port local 3001. Sa base PostgreSQL reste sur le réseau Docker dédié. Les comptes Umami servent uniquement à consulter les statistiques. Symfony ne reçoit ni les identifiants du backoffice ni les données de navigation.

Le serveur TanStack additionne les chargements HTML de l’accueil et transmet les vues par lots à Umami via le réseau Docker interne `audience`. Le navigateur ne contacte pas le collecteur. La route `/admin` redirige vers l’interface privée. Voir [le fonctionnement de la mesure](umami.md).
