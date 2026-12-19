# Historique Git du dossier

Chaque dossier est versionné dans un dépôt Git **local** (`.git` à la racine du dossier). Aucun remote n'est ajouté, et rien n'est jamais poussé, récupéré ou publié. L'avocat n'a rien à configurer : les commits sont faits en arrière-plan par le serveur, et l'historique s'affiche dans l'onglet Suivi des modifications.

Code : `server/piecemaker/folder-history/`. Branchement : une option `folderHistory` du harnais de chat (`harness/chat-harness.ts`) et la publication des projets (`index.ts`). Aucun fichier CloudCLI n'est modifié.

## Commits produits

| Déclencheur | Sujet | Corps |
|---|---|---|
| Premier passage sur un dossier sans `.git` | `État initial du dossier` | — |
| Fin d'un tour non aborté qui a modifié des fichiers, quel que soit le provider (Claude, Codex, OpenCode, Mistral, Cursor) | demande de l'utilisateur (une ligne, 72 caractères au maximum, coupée entre deux mots) | conclusion de l'IA sans `<CITATIONS>` (4 000 caractères au maximum) |
| Début d'un tour, si des modifications non commitées existent | `Modifications hors IA` | liste `A/M/D chemin` (200 lignes au maximum) |
| Modification faite par l'avocat (Word, Finder, éditeur), après 2 min sans nouvelle écriture | `Modifications hors IA` | idem |
| 30 s après le démarrage du serveur, pour les dossiers déjà versionnés | `Modifications hors IA` | idem (ce qui a été fait app fermée) |

Auteur, imposé par variables d'environnement (les réglages Git du dossier sont inutiles) : pour un tour IA, le provider et le modèle de la session (`Claude opus <claude@localhost>`, `Codex gpt-5.5 <codex@localhost>`, `Mistral mistral-medium-latest <mistral@localhost>`, sans modèle s'il n'est pas transmis) ; pour l'état initial et les « Modifications hors IA », l'utilisateur (`user.name` / `user.email` du Git global, à défaut le nom de session de l'ordinateur et `<nom>@localhost`). Le serveur fait tous les commits, l'IA n'en signe aucun. Les options `commit.gpgsign=false` et `--no-verify` sont appliquées à chaque commit.

## Performance

- `begin` et `end` sont synchrones et ne font que de la tenue de compte en mémoire : le chat n'attend jamais Git.
- Une file globale garantit qu'un seul processus `git` tourne à la fois, tous dossiers confondus. Ce processus est lancé en priorité basse. Une tâche « hors IA » déjà en attente pour un dossier n'est pas dupliquée.
- La surveillance passe par `fs.watch` récursif, notifié par l'OS (FSEvents, ReadDirectoryChangesW), avec un seul watcher par dossier et aucun parcours de l'arborescence. Le coût est nul quand rien ne bouge. La liste des dossiers n'est relue que lorsque la publication des projets (cycle existant de `project-registry.ts`) détecte un changement.
- Les options `core.untrackedCache` et `core.preloadIndex` sont activées : `git add -A` ne relit que les fichiers modifiés.

## Exclusions et fichiers déjà suivis

Le bloc PieceMaker de `.git/info/exclude` est invisible pour l'avocat ; aucun `.gitignore` n'est créé. Il exclut :
- les dossiers `.piecemaker/`, `.claude/`, `.codex/`, `.cursor/`, `.grok/`, `.opencode/`, `.vibe/`, `.agents/` et `node_modules/` ;
- les fichiers `mapping*.json`, `*_sensitive_map.json`, `.env*` et `*.env`, les verrous Word et LibreOffice (`~$*`, `.~lock.*`), `*.lock`, `*.tmp` et `.DS_Store`.

PieceMaker exclut aussi `auth.db` et ses fichiers auxiliaires (`-wal`, `-shm`, `-journal`). Si Git suit déjà ces fichiers, un mapping ou un fichier d’environnement, PieceMaker suspend l’historique automatique du dossier.

Dans `.piecemaker/`, cette protection couvre aussi les bases `.db`, `.sqlite` et `.sqlite3` et leurs fichiers auxiliaires. Un plan déjà suivi par Git reste versionné et ne bloque plus l’historique.

## Dossiers laissés tranquilles

- Dossier situé à l'intérieur d'un dépôt Git parent.
- Dépôt Git déjà présent mais créé hors PieceMaker (pas de bloc PieceMaker dans `info/exclude`), par exemple un projet de code ouvert dans l'app. Exception : un dépôt vide, sans commit ni fichier indexé (bouton « Initialiser » de l'onglet Suivi des modifications), est repris.
- `git` absent, ou `.git/index.lock` présent : la tâche est abandonnée, et la suivante rattrapera le retard.

Toute erreur est loguée puis ignorée (fail-open).

## Retour arrière par l'IA

L'IA utilise Git en shell, sans outil MCP. Le skill `piecemaker` lui indique `git log`, `git show`, `git diff` et `git restore --source <sha> -- fichier`. Il lui interdit `reset`, `rebase`, `switch`, `stash`, `clean`, les commits manuels et tout remote.

Dans un dossier au bouclier vert, `protect-originals.mjs` refuse les commandes Git qui feraient sortir le contenu d'un objet :
- les sous-commandes `cat-file`, `archive`, `bundle`, `fast-export` et `format-patch` ;
- les options `-a`, `--text`, `--binary`, `--textconv` et `--ext-diff` ;
- tout argument `rev:chemin` qui vise une pièce protégée, un mapping ou un secret.

## Limites connues

- Une modification faite par l'avocat *pendant* un tour IA est rangée dans le commit de ce tour.
- Si l'IA écrit dans les toutes premières millisecondes d'un tour, alors qu'un commit « hors IA » est en cours, ce fichier peut se retrouver dans ce commit.
- Les sujets et corps de commit contiennent les vrais noms : le dépôt est local. Ils ne partent vers un modèle que par le prompt : `gitStatus` injecté par Claude Code en début de session, sortie de `git log` lue en shell par n'importe quel provider. hudsucker réécrit tout le corps JSON (prompt système, messages, sorties d'outils) pour Anthropic, OpenAI (Codex, OpenCode) et Mistral, donc ces sujets partent anonymisés. Cursor n'est pas interceptable et reste bloqué tant qu'un mapping existe.
- La troncature du sujet (72 caractères) et du corps (4 000) coupe entre deux mots : un nom tronqué (« Dupo… ») ne serait plus reconnu par le mapping. Un nom composé peut perdre ses derniers mots ; le premier reste anonymisé s'il figure seul dans le mapping.
- Restaurer une pièce protégée (PDF, image) par `git restore` reste refusé par le contrôle de chemins préexistant du hook. Seuls les fichiers lisibles par l'IA se restaurent.
- Le dépôt grossit d'une copie complète à chaque version d'un `.docx` ou d'un PDF. Un `.git` placé dans un dossier synchronisé (iCloud, OneDrive) peut se corrompre.
