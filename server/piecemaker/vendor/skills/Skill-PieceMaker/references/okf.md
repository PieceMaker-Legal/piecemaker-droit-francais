# Bundle OKF (`pm okf`)

`.piecemaker/okf/` tient une fiche courte par pièce (`faits/`) et une vue du dossier (`dossier.md`), générée par le serveur.

## Écrire

Écris les fiches avec Write ou Edit (Codex : apply_patch), en suivant le skill `okf`. Le Hérisson lance la vérification après chaque écriture : forme, liens, extrait présent dans la pièce. Corrige chaque `ERROR` et chaque `LINT`.

## Commandes

| Commande | Effet |
| --- | --- |
| `pm okf verify` | lance le validateur sur tout le bundle ; une ligne `ERROR` ou `LINT` par défaut, puis le résumé |
| `pm okf ontologie` | liste les six patterns LOF (ODP-001 à 006) et les types principaux du dossier |
| `pm okf ontologie proposer --json '{"arborescence":[…]}' [--motif "raison"]` | propose à l'avocat l'arborescence complète |

## Arborescence

L'avocat règle seul l'arborescence commune à tous les dossiers (onglet Case index, lien « Arborescence » de la légende). Pour la modifier, édite `~/.piecemaker/ontologie.json` (clé `arborescence`) avec Edit ou Write, jamais par le shell, ou lance `pm okf ontologie proposer`. Le hook `guard-ontologie` en fait une proposition ; l'avocat l'accepte, la refuse ou la modifie.

## Suivi

Un événement du suivi renvoie à une ligne `événement` d'une fiche par son texte : `"okf": "<texte sans la date>"`.
