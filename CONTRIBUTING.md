# Guide de contribution

## Prérequis

- Node.js (version 22.12 ou 24 et plus)
- pnpm (version fixée dans `package.json`)

## Installation

1. Clonez le dépôt :
   ```bash
   git clone [URL_DU_REPO]
   cd [NOM_DU_REPO]
   ```

2. Installez les dépendances :
   ```bash
   pnpm install
   ```

## Workflow de développement

1. Lancez le serveur de développement :
   ```bash
   pnpm dev
   ```

2. Lancez les tests :
   ```bash
   pnpm test
   ```

3. Vérifiez le linting et les types :
   ```bash
   pnpm lint
   pnpm typecheck
   ```

4. Lancez les tests dans un navigateur :
   ```bash
   pnpm exec playwright install chromium # Une seule fois
   pnpm test:e2e
   ```
   Pour utiliser un Chromium déjà installé, donnez son chemin dans `CHROMIUM_PATH`.

## Ajouter des dépendances

- Pour ajouter une dépendance de production :
  ```bash
  pnpm add [package-name]
  ```

- Pour ajouter une dépendance de développement :
  ```bash
  pnpm add -D [package-name]
  ```

## Mise à jour des dépendances

```bash
pnpm update --interactive
```

## Construire pour la production

```bash
pnpm build
```

## Convention de branches et commits

- Branches : `feature/nom-de-la-feature`, `bugfix/description-du-bug`
- Commits : format conventionnel (feat, fix, docs, style, refactor, test, chore)
