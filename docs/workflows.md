# Workflows du volet Word

Onglet **Workflows** du volet à droite d’un document Word (`src/piecemaker/docx/DocxWorkflowsTab.tsx`).

Un workflow se définit par :

- `nom` ;
- `ancre` (facultative) : texte du docx visé par le workflow ;
- `prompt` : consigne envoyée à l’agent ;
- `commande` (facultative) : commande `pm`, sans le `pm`.

`{document}` et `{ancre}` sont remplacés dans la commande et dans le prompt.

Les workflows intégrés sont dans `server/piecemaker/workflows.ts`. Ceux de l’utilisateur sont dans `~/.piecemaker/workflows.json` (tableau des mêmes objets, avec un `id`) et servent pour tous les dossiers ; un workflow personnel remplace l’intégré de même `id`. Un fichier illisible est signalé dans l’onglet.

## Création assistée par l’IA

Pas de formulaire. Le bouton « Créer un workflow avec l’IA » de l’onglet envoie au Chat du volet une demande qui charge le skill `workflows` (`server/piecemaker/vendor/piecemaker-plugin/skills/workflows/`, déclaré dans chaque dossier) : l’agent interroge l’avocat, cherche d’abord une commande `pm` pour la partie statique, rédige le prompt, puis enregistre et teste avec :

- `pm workflows lister` ;
- `pm workflows ecrire --json '{…}'` (crée ou remplace par `id`) ;
- `pm workflows tester <id> <document.docx>` ;
- `pm workflows retirer <id>`.

Seul le serveur écrit `workflows.json` (route locale `POST /api/piecemaker/local/workflows`, écriture atomique, fichier illisible jamais écrasé).

## Exécution

1. Le serveur (`POST /api/piecemaker/workflows/lancer`) lance d’abord la commande `pm` dans le dossier.
2. Si elle imprime, même en échouant, `{ "elements": [{ "statut": "vert|jaune|rouge", "titre", "explication", "cible" }] }`, l’onglet affiche la liste colorée ; un clic centre le document sur `cible` (texte cherché dans le docx). Sinon l’onglet affiche le texte imprimé.
3. Si la commande échoue, ou s’il n’y en a pas, le prompt part avec l’erreur dans l’onglet Chat du volet (`DocxChatTab`), qui démarre sa conversation au besoin et envoie la demande dès qu’elle est libre : l’agent règle le problème et relance la commande.
4. S’il reste des lignes jaunes ou rouges, « Faire expliquer et corriger par l’IA » envoie le prompt et ces lignes au même chat.

## Vérifier les sources

`pm docx sources <document.docx>` contrôle chaque extrait par document ou article cité (`server/modules/piecemaker-docx/docx-sources-check.service.ts`) :

- vert : le contrôle retrouve l’extrait dans la source liée ;
- jaune : doute (extrait présent à plusieurs endroits, copie partielle, version postérieure à la date demandée) ;
- rouge : à vérifier (aucune source liée, note modifiée depuis la liaison, source introuvable ou modifiée).

La cible est le texte du paragraphe qui précède l’appel de note (160 caractères au plus, coupés sur un mot).
