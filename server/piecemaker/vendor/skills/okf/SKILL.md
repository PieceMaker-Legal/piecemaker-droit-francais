---
name: okf
description: Construire, lire et vérifier l'index OKF du dossier (.piecemaker/okf/) — une fiche courte par pièce (parties, clauses, événements, versions et liens entre pièces, chacun prouvé par un extrait) et une vue du dossier. Use when the user asks to read, build, complete or check the case index, the links between documents, which version controls, amendments, clauses, parties or the timeline of the case, or the OKF index.
---

# Index OKF du dossier

L'index dit où chercher. La pièce fait foi : rouvrez-la avant de la citer.

## Lire

1. Lisez `dossier.md` : fiches, versions, modifications, contradictions, chronologie, pièces sans fiche. Par le MCP : `features.FeatureData.get`, feature `case`, collection `okf`, doc_id `dossier.md`.
2. Ouvrez seulement les fiches utiles : `faits/<nom>.md`, doc_id `faits~<nom>.md`. Ne listez pas la collection entière.
3. Une pièce sans fiche n'a pas été dépouillée. Dites-le, ou lisez-la.

## Écrire une fiche

Une pièce, un fichier `.piecemaker/okf/faits/<nom>.md`. `<nom>` est celui de sa fiche dans `documents/index.md`. Lisez la pièce entière d'abord.

```markdown
---
type: Faits
resource: "/Pièces/Avenant.pdf"
---
- statut | signé | « Signé par les deux parties le 2 avril 2026 »
- partie | [Jean Dupont](/persons/personne-physique-01.md), prestataire | « Jean Dupont, ci-après le Prestataire »
- clause | art. 2 prix : 1 200 € HT par mois | « le prix mensuel est porté à 1 200 euros hors taxes »
- événement | 2026-04-02 Signature de l'avenant n° 1 | « le 2 avril 2026 »
- modifie | [Contrat](../documents/pieces-contrat.md) art. 5 | « L'article 5 du Contrat est remplacé »
```

- Genres : `statut` (`signé` ou `projet`), `partie`, `clause`, `événement` (commence par `AAAA-MM-JJ`), `version de`, `modifie`, `remplace`, `renvoie à`, `contredit`. Les cinq derniers lient une fiche de `documents/`.
- Relevez toutes les parties, clauses, dates et tous les renvois. Une ligne par fait, sans paraphrase ni commentaire.
- L'extrait est le plus court passage continu qui prouve le fait, recopié mot pour mot, sans « … ». 240 caractères au plus ; le fait, 160.
- Pas d'extrait, pas de ligne. Ne déduisez ni lien, ni statut, ni identité.
- `signé` exige la preuve de la signature. « Version d'exécution » ou une ligne de signature vide n'en est pas une : n'écrivez pas de statut.
- L'en-tête ne contient que `type` et `resource` ; `resource` est entre guillemets.
- Ne répétez pas ce que porte `documents/` : date, nature, résumé.

`dossier.md`, `documents/` et `persons/` sont générés par le serveur : n'y écrivez jamais. Pour un Document, corrigez le Case index (`pm dossier case-index`). Pour une personne, écrivez dans la base avec l'outil `sql`, avec sa citation ; l'avocat seul fixe le côté client ou adverse.

S'il manque, créez `index.md` avec le seul frontmatter `okf_version: "0.3"` et un titre `# Dossier`.

## Vérifier

Le Hérisson lance `pm okf verify` après chaque écriture. Il signale une ligne illisible, un lien cassé et un extrait introuvable dans la pièce. Corrigez chaque ligne ou supprimez-la. Il ne juge pas si l'extrait prouve le fait : c'est à vous de le relire.

Un événement du suivi renvoie à un événement d'une fiche par son texte : `evenements.<nom>.okf` = `Signature de l'avenant n° 1`.

Les anciens concepts (`actes/`, `positions/`, `chaines/`…) restent lisibles. N'en créez plus.
