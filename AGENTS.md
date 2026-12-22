# PicoPoix

Répondre en français. Ces consignes s’appliquent à l’ensemble du monorepo.
L’agent principal coordonne le travail et reste seul responsable des modifications et du verdict.
Les sous-agents exécutent uniquement leur mission et ne lancent aucun autre agent.

## Cadre du projet

- Respecter Symfony 7.4 LTS et PHP 8.4 dans `apps/backend`, TanStack Start, React et TypeScript strict dans `apps/frontend`. Conserver les contrats API et les conventions de Composer, pnpm et Docker Compose.
- Tenir compte du VPS Ubuntu de 4 Go de RAM qui héberge aussi Umami et PostgreSQL. Évaluer le coût mémoire, les requêtes SQL et le poids du client. Garder les compilations de production dans GitHub Actions.
- Préserver l’historique Git, les changements préexistants et l’index. Justifier toute suppression de fichier. Ne jamais exposer de secrets.
- Sans autorisation explicite de l’utilisateur pour l’action concernée, aucun commit, push, déploiement ou changement sur le VPS. Un verdict GO ne donne aucune autorisation.

## Choisir le niveau de vérification

Un changement de comportement, d’API, de sécurité, de dépendances, de données, d’architecture ou de déploiement est significatif, même sur une seule ligne.
Pour une correction triviale et sans risque fonctionnel (coquille, mise en forme, documentation mineure), effectuer un contrôle ciblé et un rapport bref. Éviter la mobilisation systématique des trois agents. En cas de risque identifié, suivre le cycle complet.

## Développement significatif

1. Analyser le besoin, les critères d’acceptation, les risques et les tests pertinents. Relever l’état initial des fichiers concernés, y compris les changements déjà indexés et les fichiers non suivis.
2. Implémenter la solution minimale et les tests nécessaires en respectant le périmètre demandé.
3. Lancer le sous-agent `simplifier` sur les changements de la tâche avec leurs contraintes. Attendre ses propositions en lecture seule.
4. Évaluer chaque proposition. L’agent principal applique uniquement les simplifications justifiées qui préservent les comportements, la sécurité, la lisibilité et les tests.
5. Lancer **en parallèle** les sous-agents `reviewer` et `qa` sur le même état du code. Leur transmettre le périmètre, le diff utile, les nouveaux fichiers et les critères d’acceptation. Attendre les deux rapports sans modifier les sources.
6. Confronter les constats au code, aux exigences et aux résultats réels. Distinguer les problèmes introduits des problèmes préexistants. Motiver le rejet des alertes importantes non confirmées.
7. Corriger les problèmes confirmés dans le périmètre de la tâche et compléter les tests de régression nécessaires.
8. Après correction, relancer `reviewer` et `qa` en parallèle sur les corrections et les risques associés. **Deux cycles maximum au total**, vérification initiale comprise. Après le second, signaler tout blocage ou changement restant à vérifier, sans troisième cycle.
9. Produire le rapport final consolidé. Si un agent ou un contrôle est indisponible, le préciser et effectuer les vérifications locales possibles sans inventer de résultat.

## Rapport final

- **Fichiers modifiés** avec les créations et suppressions éventuelles.
- **Lignes ajoutées et supprimées** par rapport à l’état initial de la tâche, nouveaux fichiers compris. Signaler toute limite de comptage.
- **Dépendances ajoutées** et justification, ou aucune.
- **Simplifications effectuées** et bénéfice, ou aucune.
- **Résultats des tests** avec commandes ou contrôles, réussites, échecs et non-exécutions motivées.
- **Problèmes restants** avec priorité, impact et limites de vérification, ou aucun identifié.
- **Verdict GO / NO GO** motivé pour le périmètre demandé. NO GO si un P0 ou P1 demeure, si un critère d’acceptation manque ou si une vérification indispensable a échoué ou reste à faire. Sinon GO, en précisant les risques résiduels.

## Optimisation de la consommation de tokens

- Privilégier un seul agent par défaut.
- Appliquer directement KISS, DRY et YAGNI.
- Ne pas lancer de sous-agent pour les tâches triviales.
- Limiter les analyses aux fichiers pertinents.
- Ne pas réanalyser inutilement le dépôt entier.
- Privilégier les rapports courts.
- Utiliser les outils automatisés existants avant
  de solliciter un agent supplémentaire.

Déclenchement des sous-agents :

- Reviewer : fonctionnalité complexe ou sensible.
- Simplifier : refactorisation importante uniquement.
- QA : modification critique ou tests complexes.
- Tous les agents : uniquement avant mise en production
  ou sur demande explicite.

Éviter les boucles de correction automatiques.