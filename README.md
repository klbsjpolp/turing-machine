# Turing Machine — Version Numérique Steampunk

## Installation et utilisation

Ce projet utilise pnpm comme gestionnaire de paquets. Voici les commandes principales :

```bash
# Installation des dépendances
pnpm install

# Lancement du serveur de développement
pnpm dev

# Vérification des types et du style
pnpm typecheck
pnpm lint

# Lancement des tests
pnpm test

# Tests dans un navigateur (une fois : pnpm exec playwright install chromium)
pnpm test:e2e

# Construction du projet
pnpm build
```

La version de pnpm est fixée dans `package.json`. Si pnpm n'est pas installé, vous pouvez l'activer avec Corepack :

```bash
corepack enable
```

## Concept et Objectif

Ce projet implémente une version solo numérique du jeu de déduction « Turing Machine » dans un univers steampunk avancé. Le joueur, Maître-Machiniste, doit découvrir une combinaison secrète à 3 chiffres (1-5, associée à Saphir/Bleu, Topaze/Jaune, Améthyste/Violet) en interrogeant une machine via des schémas de test et des cartes critères dont la bonne règle est cachée.

## Mécaniques de Jeu

- **Combinaison Maîtresse** : Code secret à 3 chiffres (1-5), chacun lié à une couleur (Saphir/Bleu, Topaze/Jaune, Améthyste/Violet).
- **Cartes Critères (Vérificateurs)** : 4 à 6 par partie selon la difficulté. Chaque carte affiche de 2 à 6 règles, mais une seule est la bonne et le joueur ignore laquelle.
- **Assignation secrète** : Pour chaque carte, la bonne règle est choisie au hasard parmi celles que respecte la combinaison maîtresse.
- **Déroulement** : À chaque manche, le joueur choisit une combinaison et la soumet à une ou plusieurs cartes. La machine affiche ✓ si la combinaison respecte la bonne règle de la carte, sinon ✗, et consigne le résultat.
- **Notes** : Un clic sur une règle l'écarte (ou la rétablit). L'analyse se lance depuis le titre ou le bas de la carte.
- **Proposition** : Le joueur peut proposer n'importe quelle combinaison à tout moment, même après une analyse. Une erreur coûte la manche en cours et la suivante.
- **Objectif** : Déduire la combinaison avant la fin de la dernière manche.
- **Télémétrie** : Si `VITE_SENTRY_DSN` est défini à la construction, un résumé de chaque partie terminée est envoyé à Sentry, sans donnée qui identifie le joueur, pour valider les niveaux (voir [l'ADR-004](docs/adr/0004-game-telemetry.md)).
- **Partage** : Chaque partie affiche un code qui recrée le même casse-tête (voir [SERIALIZATION.md](SERIALIZATION.md)).

| Difficulté | Cartes à 2 règles | Cartes à 3 règles ou plus | Analyses par manche | Manches | Analyses nécessaires* |
|---|---|---|---|---|---|
| Facile | 4-5 | 0 | 4 | 6 | 2-3 |
| Moyen | 2-3 | 2-3 (3 règles) | 3 | 5 | 4 |
| Difficile | 0-1 | 4-5 | 3 | 5 | 5-6 |
| Expert | 0 | 5-6 | 3 | 5 | 7-8 |

\* Pour des joueurs simulés qui ne devinent jamais et qui savent que les bonnes règles ne laissent qu'une combinaison possible. Quelqu'un qui devine peut finir plus tôt. Le générateur mesure ce nombre et rejette les casse-têtes hors de la plage (voir [l'ADR-002](docs/adr/0002-multi-rule-cards-and-measured-difficulty.md)).

### Liste des Cartes Critères (plus de 110 vérificateurs)

Pour garantir une grande rejouabilité, la machine sélectionne ses critères parmi les catégories suivantes :

**Catégorie A : Conditions de Valeur (24 cartes)**
- `[Couleur]` est PAIR / IMPAIR (3 cartes)
- `[Couleur]` < 3 / ≥ 3 (3 cartes)
- `[Couleur]` > 3 / ≤ 3 (3 cartes)
- `[Couleur]` = 1 / ≠ 1 (3 cartes)
- `[Couleur]` = 2 / ≠ 2 (3 cartes)
- `[Couleur]` = 3 / ≠ 3 (3 cartes)
- `[Couleur]` = 4 / ≠ 4 (3 cartes)
- `[Couleur]` = 5 / ≠ 5 (3 cartes)

**Catégorie B : Comparaisons entre Couleurs (18 cartes)**
- `[Couleur1]` > `[Couleur2]` / ≤ (6 cartes, toutes permutations)
- `[Couleur1]` = `[Couleur2]` / ≠ (6 cartes, toutes permutations)
- `[Couleur]` est le plus petit ou à égalité / n'est pas le plus petit (3 cartes)
- `[Couleur]` est le plus grand ou à égalité / n'est pas le plus grand (3 cartes)

**Catégorie C : Conditions sur l'Ensemble du Code (19 cartes)**
- Somme > 8 / ≤ 8
- Somme > 6 / ≤ 6
- Somme > 12 / ≤ 12
- Nombre de chiffres pairs = 0 / ≠ 0
- Nombre de chiffres pairs = 1 / ≠ 1
- Nombre de chiffres pairs > 1 / ≤ 1
- Nombre de chiffres impairs = 0 / ≠ 0
- Nombre de chiffres impairs = 1 / ≠ 1
- Nombre de chiffres impairs > 1 / ≤ 1
- Aucune répétition / au moins deux chiffres identiques
- Exactement deux chiffres identiques / aucune répétition ou trois chiffres identiques
- Tous < 4 / au moins un ≥ 4
- Tous > 2 / au moins un ≤ 2
- Ordre strictement croissant (`S`<`T`<`A`) / non croissant
- Ordre strictement décroissant (`S`>`T`>`A`) / non décroissant
- Somme paire / impaire
- Produit > 15 / ≤ 15
- Produit > 20 / ≤ 20
- Produit > 35 / ≤ 35

**Catégorie D : Conditions Logiques et Complexes (19 cartes)**
- (`Saphir` est PAIR) OU (`Topaze` est PAIR) / les deux impairs
- (`Topaze` est PAIR) OU (`Améthyste` est PAIR) / les deux impairs
- (`Saphir` est PAIR) OU (`Améthyste` est PAIR) / les deux impairs
- (`Saphir` > 3) OU (`Topaze` > 3) / les deux ≤ 3
- (`Topaze` > 3) OU (`Améthyste` > 3) / les deux ≤ 3
- (`Saphir` > 3) OU (`Améthyste` > 3) / les deux ≤ 3
- Le chiffre du milieu (ni min, ni max) est PAIR / IMPAIR ou pas de milieu
- Le plus petit ET le plus grand sont PAIRS / au moins un est IMPAIR
- Saphir + Topaze > Améthyste / ≤ Améthyste
- Topaze + Améthyste > Saphir / ≤ Saphir
- Saphir + Améthyste > Topaze / ≤ Topaze
- Plus grand - plus petit > 2 / ≤ 2
- Au moins un chiffre = 1 / aucun 1
- Au moins un chiffre = 2 / aucun 2
- Au moins un chiffre = 3 / aucun 3
- Au moins un chiffre = 4 / aucun 4
- Au moins un chiffre = 5 / aucun 5
- Nombre de chiffres > 3 = nombre de chiffres < 3 / n'est pas égal

**Catégorie M : Cartes à plusieurs règles (34 cartes)**

Avec ces cartes, une seule analyse suffit rarement à identifier la bonne règle : plusieurs règles peuvent être vraies pour la même combinaison.

- `[Couleur]` <, = ou > 3 ; <, = ou > 4 (6 cartes)
- `[Couleur1]` <, = ou > `[Couleur2]` (3 cartes)
- Somme <, = ou > 8 ; <, = ou > 10 (2 cartes)
- Nombre de chiffres pairs : 0, 1, 2 ou 3
- Nombre de 1, de 3 ou de 4 : 0, 1 ou exactement 2 (3 cartes)
- Répétitions : triple, double ou aucune
- Ordre : croissant, décroissant ou aucun des deux
- Quelle couleur est la plus petite, la plus grande, ou l'un des deux extrêmes (3 cartes)
- Quelle couleur est PAIRE ou IMPAIRE
- Quelle couleur est = 1, = 3 ou = 4 (3 cartes)
- Quelle couleur est < 3, < 4, > 1, > 3, ou < ou > 3 (5 cartes)
- Saphir ou Topaze comparé à l'une des deux autres couleurs (2 cartes)
- Quelles deux couleurs totalisent 4 ou 6 (2 cartes)
- Somme multiple de 3, 4 ou 5

## Logique de Validation

- Le système génère la combinaison, choisit les cartes, assigne une bonne règle par carte, vérifie que la solution est unique et qu'aucune carte n'est superflue, puis mesure la difficulté.
- **Gestion des égalités** : Pour les comparaisons (ex: `Saphir > Topaze`), la condition opposée (`Saphir ≤ Topaze`) inclut le cas d'égalité. Les cartes à 2 règles sont toujours mutuellement exclusives, contrairement à certaines cartes à plusieurs règles.
- Lors d’un test, la machine compare le schéma proposé à la bonne règle de la carte testée et retourne ✓ ou ✗.

## Interface et Expérience Utilisateur

- **Sélection** : 3 panneaux (Saphir ▲, Topaze ■, Améthyste ●), chacun avec 5 boutons (1-5) et une marque ✗ pour écarter un chiffre.
- **Analyse** : la carte s'insère dans la machine, puis affiche ✓ ou ✗ avec un son et un éclair de lumière. Les sons sont synthétisés avec la Web Audio API et se coupent dans l'en-tête.
- **Petits écrans** : la combinaison, la manche et les analyses restent en haut, les actions en bas. Les cartes et le journal s'affichent à tour de rôle.
- **Accessibilité** : tout se joue au clavier, les couleurs ont un symbole, et les animations suivent `prefers-reduced-motion`.
- **Sauvegarde** : la partie reprend après un rechargement. Les données restent dans le `localStorage` du navigateur.
- **Hors ligne** : l'application est une PWA et n'utilise aucune ressource externe.

## Défi du jour, partage et statistiques

- **Défi du jour** : le même casse-tête pour tous, selon la date locale. Il est facile le lundi, moyen mardi et mercredi, difficile jeudi et vendredi, expert la fin de semaine. Il est calculé dans le navigateur à partir de la date (voir [l'ADR-003](docs/adr/0003-daily-challenge-and-local-data.md)).
- **Partage** : « Copier le lien » donne une adresse `?code=…` qui ouvre le même casse-tête. « Copier le résultat » résume la partie sans révéler la solution.
- **Score** : le nombre d'analyses est comparé à celui du joueur simulé qui sert à mesurer la difficulté.
- **Statistiques** : victoires, série, moyenne et meilleur nombre d'analyses par niveau. Chaque casse-tête compte une seule fois. Une partie abandonnée compte comme une défaite.

## Succès et Fin de Partie
- **Victoire** : Le joueur trouve la combinaison.
- **Surcharge** : Échec après la dernière manche.
- **Abandon** : L'arrêt d'urgence met fin à la partie, après confirmation, et révèle la Combinaison Maîtresse ainsi que les règles secrètes (✓) de chaque carte.
