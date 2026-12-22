# dossier

```
pm dossier sql "REQUÊTE"
pm dossier conversion [--force] [pièce…]
pm dossier verifier-mapping
pm dossier arborescence [--dossiers JSON] [--motif "raison"]
pm dossier case-index lancer [--ia claude|codex|mistral] [--modele-ia TEXT]
pm dossier case-index lire [--document TEXT] [--status answered|unanswered] [--offset N]
pm dossier case-index colonnes --questions JSON
```

## conversion

Convert and pseudonymize files as Markdown in Fichiers convertis PieceMaker. Omit documents for pending files. Return converted, alreadyReady, failedDocuments and up to 20 requested paths. After 45 seconds, check background progress without documents.

Use `--force` to convert ready documents again.

Do not poll in a loop. Work on Catala and case tracking first. Wait for the scan to finish before you update the index.

Without MinerU, a scan can produce little or no Markdown. Report this. Do not assume the document is empty.

## Vérifier le mapping

PieceMaker lance la revue après chaque conversion réussie. Les termes déjà validés restent exclus.
Si l’avocat demande la revue, lancez `pm dossier verifier-mapping` dans le dossier concerné.
La commande lance la vérification en arrière-plan. Elle ne retourne aucune identité.
Si plusieurs fournisseurs sont connectés, l’avocat choisit dans la fenêtre du mapping.
L’avocat tranche les incertitudes et valide les ajouts dans **Dossier → Mapping**. Ne validez jamais à sa place.

## index

**Le Case index est une tabular review : une seule par dossier lit toutes les pièces, une ligne par pièce, pour la chronologie et le tri.** `lancer`, `lire` et `colonnes` l’ouvrent dans la fenêtre « Analyse tabulaire » de l’onglet Dossier. Le fichier et le projet sont déduits.

- `lancer` crée l’index s’il manque, puis l’analyse. S’il existe, analyse les pièces converties absentes de l’index. Lancez-le sur accord de l’avocat.
- `lire` résume l’index : statut, questions, puis une ligne par pièce avec sa réponse courte à chaque question.
- `colonnes` adds, edits or removes questions. See `tabular.md` for the fields. Get the lawyer's approval before removal. Removal deletes the answers in the column.
- New columns have no answers. After an addition, get the lawyer's approval and call `build_index`. Changes to `consigne`, `format` or `etiquettes` keep existing answers. For new answers, get the lawyer's approval, remove the column and add it again. Renaming or removing a column requires no analysis.

La colonne de classement range chaque pièce dans l’arborescence, sans confirmation. Après `pm dossier case-index lancer`, le serveur range chaque pièce dès que sa ligne est analysée, même si l’index n’est pas affiché. Un lancement fait depuis l’interface la range quand le volet affiche la réponse. Pour corriger, l’avocat change la valeur dans le tableau.

## arborescence

`pm dossier arborescence` lit l’arborescence et la proposition en attente. L’arborescence est commune à tous les dossiers : c’est la clé `arborescence` de `~/.piecemaker/ontologie.json`. Pour proposer un changement, modifiez cette clé avec l’outil Edit ou Write (Codex : apply_patch), jamais par le shell : le hook `guard-ontologie` refuse l’écriture, fusionne la modification dans la proposition en attente (`ontologie.proposition.json`) et vous répond ce qui a changé. Chaque modification s’ajoute à la proposition en attente. `--dossiers JSON` propose aussi une arborescence complète : `[{nom, explication, type}]`, un « / » crée un sous-dossier ; `--motif` dit pourquoi. La proposition ne change rien : l’avocat accepte, refuse ou modifie chaque changement dans l’onglet Case index › Classement, puis enregistre. Une nouvelle proposition remplace la précédente. Sans arborescence, la base est Projets, Pièces, Archives, Notes et recherches. Les dossiers de premier niveau sont les types de documents. Aucun fichier n’est déplacé.

## classer

`pm dossier classer <document> <dossier>` range un document dans un dossier de l’arborescence. Le document prend le type de ce dossier ; son Markdown et son nœud suivent. `pm check` nomme les documents sans type.

## sql

Noms réels masqués. `dossier()` = affaire courante ; `dossier('nom ou id')` = une autre.

```
piecemaker_nodes(project_id, id, kind, label, doc_date, aliases_json, data_json)
  kind 'document' = pièce (doc_date AAAA-MM-JJ ; data_json.nature, .localisation)
  sinon personne, société, coordonnée (data_json.partySide, .position, .legalForm, .capital)
piecemaker_links(project_id, from_node_id, to_node_id, relation)
  'mentions' = la pièce cite l’entité
piecemaker_citations(project_id, from_node_id, to_node_id, relation, texte, piece_id, source)
  source = pièce (piece_id) ou référence libre
```

Quand une source établit une adresse, réutilisez les deux identifiants du dossier. Insérez dans `piecemaker_links` la personne ou société en `from_node_id`, l’adresse (`kind = 'address'`) en `to_node_id` et la relation `adresse`. Ajoutez dans `piecemaker_citations` le même lien, l’extrait et sa source. Une mention commune dans une pièce ne suffit pas. Plusieurs personnes peuvent partager une adresse.

### Historique judiciaire et registre

```sql
SELECT partie, relation, date, nature, juridiction, fiche_id, source, consultation
FROM historique_judiciaire WHERE project_id = dossier() ORDER BY date DESC
```

La relation `procedure_collective` relie la société au jugement. Suivez le lien `publié dans` vers l’annonce BODACC pour distinguer jugement et publication.
La relation `decision_a_verifier` indique une correspondance textuelle. Vérifiez le rôle de la partie et le dispositif avant toute conclusion.
Les relations `registre` et `publication` donnent les fiches sources. Joignez `fiche_id` à `piecemaker_nodes.id` dans le même dossier. Lisez les réserves de recherche dans `data_json.historique` de la partie.

Dates des pièces :

```
pm dossier sql "SELECT id, doc_date AS date, label AS libelle, json_extract(data_json, '$.nature') AS nature FROM piecemaker_nodes WHERE project_id = dossier() AND kind = 'document' ORDER BY doc_date IS NULL, doc_date, label"
```

Changer la date (`NULL` pour l’effacer) ou le libellé d’une pièce. Le libellé `AAAA-MM-JJ_titre` renomme le fichier :

```
pm dossier sql "UPDATE piecemaker_nodes SET doc_date = '2024-03-01', label = '2024-03-01_Lettre' WHERE project_id = dossier() AND kind = 'document' AND id = 'doc:1'"
```

Une écriture ouvre l’index.

## Sources des notes Word

For Word notes, follow “Link sources” in `docx-cli`.
