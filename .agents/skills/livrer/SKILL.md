---
name: livrer
description: Mène une modification de PieceMaker de la branche à la branche principale, puis à une version publiée. Use when l'utilisateur demande de modifier le code, commiter, pousser, fusionner, livrer ou publier une version.
---

# Livrer

## Commencer

1. Travaille dans le dépôt de référence. Ne crée ni worktree, ni clone, ni stash.
2. Lance `git fetch origin`, `git status`, puis `git log --oneline origin/main..HEAD`. Si des changements ou des commits non fusionnés ne viennent pas de toi, arrête-toi et signale-les.
3. Lance `git switch -c <type>/<sujet> origin/main`, ou utilise le nom de branche imposé par la session.

## Commiter

- Titre : `<type>(<scope>): <résumé>`, en français, 72 caractères maximum, sans point final.
- Mets le détail dans le corps, seulement s'il explique un choix.
- Un commit par sujet. Ajoute les fichiers un par un, jamais `git add -A`.
- Ne contourne jamais un contrôle avec `--no-verify`.

## Vérifier

1. Lance `git fetch origin`, puis `git merge origin/main`.
2. Lance `npm run typecheck`, `npm run lint`, `npm test` et `npm run test:client`, l'un après l'autre.
3. Si un test échoue, corrige-le. N'écris « échec déjà présent » qu'après l'avoir reproduit sur `origin/main`.

## Fusionner

1. Si tout passe, lance `git push origin HEAD:main`. Si le push est refusé, reprends à « Vérifier ». Ne force jamais.
2. Lance `git switch --detach origin/main`, puis `git branch -d <branche>`.
3. Lance `gh run list --branch main --limit 5`. En cas d'échec, lis la cause avec `gh run view <id> --log-failed`.

## Publier une version

1. Attends que l'utilisateur demande une version et choisisse `patch`, `minor` ou `major`.
2. Lance `gh workflow run release.yml --ref main -f increment=<choix>`.
3. Vérifie la version sur GitHub et npm avant d'annoncer la publication.

## Rendre compte

Dis où se trouve le changement : branche, branche principale ou version publiée. Cite les tests lancés et leur résultat.
