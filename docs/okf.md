# Index OKF du dossier

L'index suit le principe de Harvey Graph : pour chaque pièce, les parties, les clauses, les événements et les renvois, chacun avec son extrait littéral, puis les liens entre pièces. Il dit où chercher ; la pièce fait foi. Le format reste l'Open Knowledge Format 0.3.

Harvey ne publie ni la liste complète de ses liens, ni ses consignes d'extraction, ni son mode de contrôle. Les genres, les limites de longueur et la règle de la version qui fait foi sont donc des choix de PieceMaker.

## Contenu de `.piecemaker/okf/`

| Fichier | Contenu | Auteur |
| --- | --- | --- |
| `faits/<pièce>.md` | `type: Faits`, `resource`, puis une ligne par fait : `- genre \| fait \| « extrait »` | l'agent, avec le skill `okf` |
| `dossier.md` | fiches, versions, modifications, remplacements, contradictions, chronologie, pièces sans fiche | le serveur (`faits.ts`) |
| `documents/` | une fiche par pièce du Case index | le serveur (`documents.ts`) |
| `persons/` | une fiche par personne ou organisation de la base | le serveur (`persons.ts`) |

Genres : `statut` (`signé`, `projet`), `partie`, `clause`, `événement` (date `AAAA-MM-JJ` en tête), `version de`, `modifie`, `remplace`, `renvoie à`, `contredit`. Les cinq derniers visent une fiche de `documents/`. Un fait compte 160 caractères au plus, un extrait 240.

**Version qui fait foi.** `dossier.md` regroupe les pièces liées par `version de`. Une seule pièce signée et non remplacée par une pièce signée : elle fait foi. Sinon, la version est indéterminée.

Rien n'est masqué à l'agent. Rien n'est chargé d'office : il lit `dossier.md`, puis les fiches utiles, dans le dossier ou par le MCP (`FeatureData.get`, feature `case`, collection `okf`, `dossier.md` ou `faits~<pièce>.md` ; l'ancien identifiant en base64url reste accepté).

Les concepts LOF d'un index antérieur (`actes/`, `positions/`, `chaines/`…) restent lus et vérifiés ; l'agent n'en crée plus. Les six patterns restent affichés par `pm okf ontologie`.

Le Case index (la revue tabulaire de toutes les pièces) reste dans SQLite (`server/piecemaker/okf/index-store.ts`) ; son `.json` dans `Tabular Review/` est une vue réécrite après chaque écriture. La nuit, le dream de l'agent central entretient l'index (voir [orchestrateur.md](orchestrateur.md)).

## Vérification

`pm okf verify`, ou le bouton Vérifier de l'onglet Case index, lance `validate.py --strict` du skill `okf` sur le bundle. Chaque ligne `ERROR` (frontmatter, lien cassé) ou `LINT` (concept orphelin, champ recommandé absent) est rendue, puis le résumé. Il contrôle aussi chaque ligne de `faits/` : forme, longueur, et présence de l'extrait dans le texte converti de la pièce. Une pièce non convertie est signalée. Il ne juge pas si l'extrait prouve le fait. Le Hérisson le lance après chaque écriture sous `okf/`. Sans `index.md`, `verify` demande de créer le bundle.

## Lecture par l'interface

`GET /api/piecemaker/okf` lit les concepts valides. Pour chacun : identifiant (chemin dans le bundle), `type` (pour un Document, le type principal d'après l'arborescence), `lof` (le `type` du concept), titre, description, pièce, date et relations. Une fiche `Faits` s'ajoute au Document de sa pièce : ses liens deviennent des relations, ses autres lignes la section « Faits ». Une relation suit chaque lien Markdown vers un autre concept ; elle porte le type de la cible, le Document de la même pièce et la citation du concept.

L'onglet Case index garde le tableau, le graphe, la fiche et la visionneuse. Le graphe se manipule librement (glisser un nœud, déplacer le fond, zoom à la molette) ; il ne montre que les pièces (dossiers de type `Pièces`) et les concepts liés. Le lien « Arborescence » de la légende ouvre le Classement ; l'ontologie n'est plus affichée. Dans la visionneuse, « Lien OKF » sur un passage le met en pastille dans le chat, avec une demande à l'assistant : l'avocat ne pose plus de lien à la main.

## Types

Le type principal d’un document suit le champ `type` du dossier, hérité du parent. Sans ce champ, le nom du dossier de premier niveau reste le type. Sans arborescence, la classification par défaut s’applique. Un document hors arborescence reçoit `Non classé` ; la vérification le signale. `Non classé` est réservé.

Le graphe montre les documents des types du graphe (par défaut `Pièces`), les rôles, et les autres concepts sur demande.

L'avocat seul fixe l'arborescence, donc les types de documents. Elle est commune à tous les dossiers : c'est la clé `arborescence` de `~/.piecemaker/ontologie.json`, scellée. Au premier démarrage, la plus récente des anciennes `.piecemaker/arborescence.json` des dossiers devient l'arborescence commune ; ces fichiers ne sont plus lus. L'agent la lit avec `pm dossier arborescence` et modifie la clé `arborescence` de `ontologie.json` avec Edit, Write ou apply_patch : le hook `guard-ontologie` refuse l'écriture, applique la modification à la proposition en attente (ou au fichier actuel), la fait valider par `pm okf ontologie proposer` et répond à l'agent ce qui a changé. Sans hook, l'agent propose une arborescence complète avec `pm dossier arborescence --dossiers JSON --motif "…"` ou `pm okf ontologie proposer --json '{"arborescence":[…],"motif":"…"}'`. La proposition est écrite dans `ontologie.proposition.json` ; elle ne s'applique pas. Le Classement (lien « Arborescence ») la montre en suivi des modifications : l'avocat accepte, refuse ou modifie chaque changement, puis enregistre, ce qui supprime la proposition (`DELETE /classification/proposition` du plugin Tabular review pour « Tout refuser »). L'enregistrement met à jour la colonne Classement des revues de tous les dossiers. Un bandeau de l'onglet Case index signale une proposition en attente.

## Fichier commun

`~/.piecemaker/ontologie.json` (ou `$PIECEMAKER_HOME/ontologie.json`), un seul fichier commun à tous les dossiers : `{ "arborescence": [{ name, explanation, type? }], "sceau" }`. Les clés `relations` et `documentTypes` d'un fichier antérieur sont ignorées et disparaissent au prochain enregistrement. Un fichier illisible fait appliquer l'arborescence par défaut, avec un message.

Le serveur scelle le fichier à chaque enregistrement : `sceau` est un HMAC-SHA256 de l'arborescence, calculé avec la clé `ontologie.cle` du même répertoire (créée au premier enregistrement, mode 600). Un fichier dont le sceau ne correspond pas a été modifié hors de l'onglet Case index : l'arborescence par défaut s'applique, `verify` et l'onglet Case index le signalent, et l'avocat l'enregistre de nouveau.

- `verify` contrôle `ontologie.json` et `ontologie.proposition.json` : clés de premier niveau (`arborescence`, `motif`, `sceau`, `date`), sans clé inconnue, puis valeurs conformes aux règles.
- Le hook `guard-ontologie` refuse à l'agent toute écriture directe dans `~/.piecemaker/ontologie.json`, et tout accès à `ontologie.cle`. Il est branché sous Claude (`Write|Edit|MultiEdit|NotebookEdit|Bash|Read|Grep|Glob`), sous Codex (`Bash|apply_patch`, patch lu dans `tool_input.command`) et dans le chat Mistral (`mistral-sdk/tools.ts`, avec `protect-originals`).
- Une commande shell qui nomme l'un de ces fichiers n'est admise que si chacun de ses segments est une lecture (`cat`, `grep`, `jq` sans `-i`, `find` sans `-delete` ni `-exec`, `pm`…), sans redirection vers un fichier ni substitution de commande.

## Documents (`documents/`)

`documents.ts` génère `okf/documents/` depuis le Case index du dossier (SQLite, `loadIndex`) à chaque `read` et `verify`, sans appel au modèle. Une fiche par ligne dont la pièce existe dans un dossier d'un type du graphe (par défaut `Pièces`, contrôle `resourceError`) : `type: Document`, `title` (titre de l'Index, sinon libellé de la ligne), `description` (colonne Résumé, Synthèse, Objet ou Événement, sinon nature et date), `resource`, `date` (colonne Date, en `AAAA-MM-JJ`), `nature` (colonne Nature, Type de pièce ou Type de document), `generated: {by: index, at}` (fin d'analyse de la ligne). Le corps liste les colonnes remplies. Le nom suit le chemin de la pièce sans extension (`Pièces/Contrats/Contrat.pdf` → `pieces-contrats-contrat.md`, empreinte ajoutée au-delà de 80 caractères ou en cas de collision). `documents/index.md` les liste par date ; le `index.md` racine reçoit un lien vers lui s'il en manque. Toute fiche que le Case index ne génère pas disparaît, comme dans `persons/` ; une fiche Document écrite à la main pour une pièce du Case index est remplacée, et les liens du bundle qui la visaient sont réécrits. Sans Index ou sans `index.md` racine, rien n'est écrit. L'avocat corrige l'Index dans l'onglet Case index, l'agent par `pm dossier case-index`.

## Personnes et organisations (`persons/`)

`persons.ts` génère `okf/persons/` depuis la base du dossier à chaque `read` et `verify` : une fiche par personne (`cco: Person`) ou organisation (`cco: Organization`), nommée d'après son code, avec désignation, liens, citations et pièces qui la mentionnent. `persons/index.md` classe les fiches par auteur (`gliner` À trier, `agent` À vérifier, `human` Validé) et liste les éléments non rattachés. L'agent complète la base par l'outil `sql`, jamais les fichiers ; un Rôle lie sa fiche `/persons/<code>.md` et en prend le côté.

Un changement de code (`renameNode`) garde l'ancien code dans `data_json.codes_retires`. À la génération suivante, chaque lien du bundle vers l'ancienne fiche (`/persons/…` ou relatif) est réécrit vers la nouvelle, sauf si une fiche actuelle porte encore l'ancien nom.

## Suivi du dossier

Un événement du suivi renvoie à un concept daté par son titre : `evenements.<nom>.okf` = `title` du concept, qui porte `date`, `resource` et `citation` (`premiseDate`). À défaut, il renvoie au texte d'une ligne `événement` d'une fiche `faits/`.

## Limites connues

- Un bundle au format 0.2 (fiches LOF, `_parties/`, `relations` en frontmatter) n'est pas repris : `verify` le signale jusqu'à ce que l'agent le reconstruise.
- Les tables SQLite de l'ancien OKF restent dans les bases existantes, sans lecteur.
- Les revues tabulaires ne se lient plus à un concept.
- Délier un élément dans l'onglet Dossier n'empêche pas le scan suivant de recréer le lien.
- Une commande qui fabrique le chemin de `ontologie.json` sans le nommer échappe au hook ; le sceau détecte alors une arborescence modifiée.

## Fichiers

| Rôle | Fichier |
| --- | --- |
| Fiches `faits/`, `dossier.md`, contrôle des extraits | `server/piecemaker/okf/faits.ts` |
| Vue MCP | `server/piecemaker/vendor/mcp/features/vue-dossier.mjs` |
| Lecture du bundle | `server/piecemaker/okf/bundle.ts` |
| Documents générés depuis le Case index | `server/piecemaker/okf/documents.ts` |
| Fiches `persons/` | `server/piecemaker/okf/persons.ts` |
| Routes, validateur, `premiseDate` | `server/piecemaker/okf/index.ts` |
| Skill, validateur, contexte LOF | `server/piecemaker/vendor/skills/okf/` |
| Case index (SQLite, vue `.json`) | `server/piecemaker/okf/index-store.ts` |
| Arborescence commune, sceau | `server/piecemaker/okf/ontology.ts`, `server/piecemaker/okf/sealed.ts` |
| Proposition de l'assistant | `server/piecemaker/okf/ontology-proposal.ts` |
| Garde d'écriture | `server/piecemaker/vendor/piecemaker-plugin/scripts/guard-ontologie.mjs` |
| Commande `pm okf` | `server/piecemaker/vendor/skills/Skill-PieceMaker/scripts/pm.mjs` |
| Tableau, graphe, appels | `plugins/piecemaker-dossier/src/okf.ts`, `okf-card.ts` |
| Socle LOF et Classement | `plugins/piecemaker-dossier/src/ontology.ts` |
| Visionneuse | `plugins/piecemaker-dossier/src/editors.ts` |
