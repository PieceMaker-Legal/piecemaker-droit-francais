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

Une pièce, un fichier `.piecemaker/okf/faits/<nom>.md`. `<nom>` est celui de sa fiche dans `documents/index.md`.

Chaque tour renvoie toute la conversation : faites-en le moins possible.

1. Lisez `.piecemaker/okf/documents/index.md` avec l'outil de lecture de fichiers : il donne le nom de chaque fiche et le chemin de chaque pièce. Ne cherchez pas d'autre outil. Lisez `dossier.md`, s'il existe, seulement pour compléter un index : il liste les pièces sans fiche.
2. Lisez en un seul tour, en parallèle, toutes les pièces du lot, en entier : 15 pièces au plus, moins si elles sont longues.
3. Écrivez en un seul tour, en parallèle, toutes leurs fiches.
4. S'il reste des pièces, confiez chaque lot à un sous-agent, avec ce skill. Sans sous-agent, arrêtez-vous après le lot et dites combien de pièces restent : une nouvelle session reprendra.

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
- Une clause garde ses conditions et ses exceptions (« manquement grave », « sauf fraude ») dans le fait, pas seulement dans l'extrait.
- `contredit` : deux pièces donnent un fait, un montant ou une date différents, ou deux décisions jugent en sens contraire. Un désaccord entre parties ou une décision critiquée est un `renvoie à`.
- `version de` relie le projet à l'acte signé.
- L'extrait est le plus court passage continu qui prouve le fait, recopié mot pour mot, sans « … ». 240 caractères au plus ; le fait, 160.
- Pas d'extrait, pas de ligne. Ne déduisez ni lien, ni statut, ni identité.
- `signé` exige la preuve de la signature. « Version d'exécution » ou une ligne de signature vide n'en est pas une : n'écrivez pas de statut. Seuls les actes à signer en ont un : jamais une facture, un rapport ou une décision.
- L'en-tête ne contient que `type` et `resource` ; `resource` est entre guillemets.
- Ne répétez pas ce que porte `documents/` : date, nature, résumé.

`dossier.md`, `documents/` et `persons/` sont générés par le serveur : n'y écrivez jamais. Pour un Document, corrigez le Case index (`pm dossier case-index`). Pour une personne, écrivez dans la base avec l'outil `sql`, avec sa citation ; l'avocat seul fixe le côté client ou adverse.

S'il manque, créez `index.md` avec le seul frontmatter `okf_version: "0.3"` et un titre `# Dossier`.

## Vérifier

Le Hérisson lance `pm okf verify` après chaque écriture et vous renvoie les erreurs : ligne illisible, lien cassé, extrait introuvable dans la pièce. Corrigez ou supprimez chaque ligne signalée, sans relire les autres fiches. Ne lancez pas la vérification vous-même et n'écrivez pas de script de contrôle. Sans erreur signalée, terminez en une phrase. Le Hérisson ne juge pas si l'extrait prouve le fait : pesez-le en écrivant la ligne.

Un événement du suivi renvoie à un événement d'une fiche par son texte : `evenements.<nom>.okf` = `Signature de l'avenant n° 1`.

Les anciens concepts (`actes/`, `positions/`, `chaines/`…) restent lisibles. N'en créez plus.
