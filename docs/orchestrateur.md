# Orchestrateur de projet

Reproduction dans PieceMaker du fonctionnement de Claude Projects, pour le travail juridique d'un avocat : un chat de projet tenu par un **orchestrateur**, qui délègue chaque travail de fond à un **fil** (thread). Chaque fil est une session CloudCLI ordinaire (même chat, streaming, outils, autorisations, copie Markdown), sur Claude, Codex ou Mistral selon les providers connectés. Il n'y a ni code ni dépôt ni PR côté avocat : les résultats sont des **livrables** du dossier.

L'interface est intégrée directement aux composants CloudCLI (choix explicite de l'utilisateur, exception à « Add, don't edit ») : bouton natif du panneau de gauche, chat CloudCLI ordinaire, volet de droite natif. Fichiers upstream touchés : `src/modules/sidebar/SidebarProjectSessions.tsx`, `src/shared/types.ts` (`AppTab` `agent`), locales `en`/`fr` (`sidebar.json`, `common.json`), `server/modules/websocket/services/chat-websocket.service.ts` (`displayContent` de `runDetachedChatTurn`).

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `server/modules/piecemaker-orchestrateur/types.ts` | Modèle de données (état du projet, fils, messages, décisions, livrables, minuteries, dépendances injectées). |
| `server/modules/piecemaker-orchestrateur/prompt.ts` | Règles de l'orchestrateur et des fils, format des wakes, préambule et reprise à froid. |
| `server/modules/piecemaker-orchestrateur/store.ts` | Lecture/écriture atomique de l'état et de la mémoire d'un dossier. |
| `server/modules/piecemaker-orchestrateur/service.ts` | Cœur : wakes, minuteries, fils, autorisations, outils. Toutes les dépendances sont injectées (`OrchestratorDependencies`). |
| `server/modules/piecemaker-orchestrateur/routes.ts` | Routes authentifiées de l'interface et route locale (boucle locale) des MCP. |
| `server/modules/piecemaker-orchestrateur/index.ts` | Exports. |
| `server/modules/piecemaker-orchestrateur/tests/*.test.ts` | Tests `node:test` avec dépendances simulées (modèle : `server/modules/piecemaker-suivi/tests/taches.test.ts`). |
| `server/piecemaker/index.ts` | Câblage : dépendances réelles, montage des routes. |
| `server/piecemaker/vendor/mcp/orchestrateur/server.mjs` | MCP des outils de l'orchestrateur. |
| `server/piecemaker/vendor/mcp/fil/server.mjs` | MCP des outils d'un fil. |
| `server/piecemaker/vendor/mcp/orchestrateur/client.mjs` | Client commun : appelle `POST /api/piecemaker/local/orchestrateur/call` sur la boucle locale (découverte du port comme `vendor/installer/lib/conversion-client.mjs`). |
| `server/piecemaker/mcp-declaration.ts` | Déclare `fil` dans le projet et retire les anciennes déclarations partagées d’`orchestrateur`. |
| `server/piecemaker/orchestrator-runtime.ts` | Enregistre les messages du compositeur et sert les pages d’historique du chat depuis l’état du dossier. |
| `src/piecemaker/sidebar-anonymization/SidebarShortcuts.tsx` | Les boutons IDE et PieceMaker Agent central restent au-dessus des onglets. Le second ouvre la session renvoyée par `POST /central/session`. `SidebarProjectList` exclut le dossier de cet agent. |
| `src/modules/piecemaker-workspace-tabs/agent/useCentralAgent.ts` | `GET /central` une fois par page : chemin, projet et session de l'agent central. |
| `src/modules/sidebar/SidebarAgentButton.tsx` | Bouton natif « PieceMaker Agent » au-dessus de « Nouvelle session » : `POST /session` puis sélection de la session comme un clic du panneau. |
| `src/modules/sidebar/SidebarTabularReviewButton.tsx` | Bouton natif « Analyse Tabulaire » sous « Nouvelle session » (dossiers protégés, remplace l'injection DOM du plugin). |
| `src/modules/piecemaker-workspace-tabs/agent/` | Client des routes, état (`GET /state` toutes les 2 s), `useAgentSession` (la session courante est-elle l'agent du dossier ?), `AgentPanel` (onglets) et `AgentCards` (décisions, autorisations, widgets, connexions à traiter). |
| `src/modules/piecemaker-workspace-tabs/WorkspacePanels.tsx`, `WorkspaceIconTabs.tsx` | Volet `agent` des volets de droite, ouvert par défaut dans la session de l'agent ; bouton `PanelRight` dans la barre d'icônes du haut, visible seulement dans cette session. |

## Agent central (multi-dossiers)

Un agent placé au-dessus des dossiers, sur le modèle exact de Claude Projects : un chat de coordination, des fils lancés et suivis par lui, chaque fil travaillant dans un seul dossier choisi par l'avocat. C'est le même service, la même interface et les mêmes outils que l'agent d'un dossier ; seules changent les règles ci-dessous (`central` dans `projectService`).

- **Dossier propre** : `<CLOUDCLI_HOME>/PieceMaker Agent` (`centralRoot` des dépendances, câblé dans `server/piecemaker/index.ts`). Son état est dans `.piecemaker/orchestrateur/` comme pour un dossier. La session de chat y étant créée, CloudCLI l'enregistre comme projet : il passe ainsi par le proxy d'anonymisation (dictionnaire commun à tous les dossiers), mais il est retiré de la liste des dossiers du panneau gauche et des `approvedFolders` de l'orchestrateur.
- **Dossiers choisis** : `settings.folders` ne contient que des dossiers CloudCLI (chemin ou nom unique, tout autre est refusé). L'avocat les coche dans Paramètres › « Dossiers de l'agent central » ; l'agent ne peut que demander (`start_thread` sur un dossier non coché → carte d'accès, le fil attend l'accord). Le dossier propre de l'agent n'est jamais un dossier de travail.
- **Un fil, un dossier** : `start_thread` exige `folder` (pris dans `list_devices`, qui liste les dossiers avec `allowed`). La session du fil est créée dans ce dossier, donc rangée dans son panneau à côté des sessions de l'avocat. Le premier message du fil fixe son dossier et lui interdit les autres. Claude reçoit des règles `Read(//<autre dossier>/**)` et `Edit(//<autre dossier>/**)` dans `disallowedTools`. Les livrables sont relatifs au dossier du fil.
- **Wakes** : un événement de fil porte `folder`. Le préambule ajoute `CENTRAL_RULES` (`prompt.ts`) et la liste des dossiers choisis.
- **Démarrage** : PieceMaker s'ouvre sur l'agent central quand l'adresse ne vise ni session ni dossier (`useOpenCentralAtStartup`, une fois par chargement).
- **Routes** : `GET /central` → `{ project, projectId, sessionId }` ; `POST /central/session` → crée la session si besoin et renvoie aussi `provider`. Les autres routes acceptent `project` = dossier propre de l'agent central.
- **Volet** : `state.central` et `state.dossiers` ; l'onglet Fils regroupe les fils par dossier.

### Brain

L’agent central s’ouvre dans le brain (`server/piecemaker/brain.ts`). L’avocat en choisit l’emplacement dans Paramètres › Brain (`PUT /central/brain`, enregistré dans `~/.piecemaker/brain.json`, par défaut `<CLOUDCLI_HOME>/PieceMaker Agent`) ; un dossier juridique est refusé. Changer l’emplacement déplace tout le brain (profil, skills, paires des dossiers, index `dossiers.json`, état de l’orchestrateur) : `brain.move` renomme le dossier, ou le copie liens compris puis efface l’ancien s’il change de disque ; il refuse un dossier non vide, et un emplacement dans l’ancien brain ou qui le contient. À l’ouverture, le brain reçoit :
- `AGENTS.md`, lien vers `~/.piecemaker/custom/perso.md` (copie sous Windows si le lien échoue) : le profil reste lu par les agents de dossier comme avant ; `CLAUDE.md` ne contient que `@AGENTS.md` ;
- `projects/<nom du dossier>/` : la paire du dossier, rien d’autre que `About.md` (statut, ce qu’est le dossier), `Timeline.json` (écrit par le serveur : étape du dossier, `synthese`), le script `synthese.mjs` et `goals/<goal>/`. Un goal est un acte à produire ou une procédure à mener ; il contient un ou plusieurs actes et quatre fichiers : `Goal.md` et `Memory.md` (200 lignes chacun, sans frontmatter), `Archive.md` (sans limite, ce qui ne sert plus) et `Timeline.json` (`actes` réglés par l’avocat, `evenements`, `echeances`, `matter`). Le goal `principal` répond au suivi `suivi.json`, un goal `<g>` à `<g>-suivi.json` ; `readRoadmap` et `writeRoadmap` assemblent l’ancienne forme pour le moteur de suivi. Le contenu sans lien direct ou indirect avec le client (`partySide = client` dans la base) est hors sujet. Le nom vient de l’index `<brain>/.piecemaker/dossiers.json` (chemin réel → nom, suffixe « (2) » si deux dossiers portent le même nom). Le moteur de suivi, le Matter board, `pm`, la vue Feature `case` et le Hérisson lisent et écrivent cette paire quand le dossier est dans le brain (`vendor/piecemaker-plugin/scripts/lib/brain-case.mjs`, `modules/piecemaker-suivi/case-store.ts`) ; sinon, ils gardent les fichiers `.piecemaker/` du dossier. Un dossier n’entre dans le brain que par un choix : l’avocat ou l’agent central le met dans les dossiers de l’agent central, ou l’agent central y ouvre un fil (`prepareCase`) ; aucun autre accès ne l’y ajoute. Au premier accès, une ancienne `Roadmap.json`, les sections « Mémoire » d’`About.md` et les anciens `*-suivi.json`, `etapes.json` et `memoires/*.md` du dossier passent dans `goals/`, puis sont renommés `.migre`.
- Pas de doublon : les parties restent dans la base du dossier (le Matter board les y lit ; `matter.client` et `matter.parties` sont refusés dans un suivi du brain) et un événement daté par une prémisse de l’index y renvoie (`evenements.<nom>.okf`, la date et sa preuve sont relues dans l’OKF).
- `synthese.mjs` : script visible, modifiable par l’agent, lancé par `pm check`. Il reçoit les points du bilan et un `pm` pour interroger la base, et son résultat (état des parties et de l’index : `valide` ou `à exécuter : …`) est écrit sous `synthese` dans `Timeline.json`. L’agent ne peut écrire ni ce fichier ni les `actes` d’un goal (Hérisson).
- Accès : l’agent central voit tout le brain ; une session de dossier n’y ouvre que sa propre paire.
- Onglet Contexte de l’agent central : liste « Dossiers » (le + ajoute un dossier connu à ceux qu’il suit) ; sous chaque dossier, « About » s’édite en texte (200 lignes au plus), « Goals » liste les goals (édition de `Goal.md`, `Memory.md`, `Archive.md`, création d’un goal) et « Timeline » montre la synthèse puis les échéances et événements de chaque goal, ligne par ligne. L’onglet Contexte d’un agent de dossier montre les goals de son dossier. Routes `GET /case`, `PUT /case/about`, `PUT /case/goal` et `PUT /case/roadmap` (`case-pair.ts`), ouvertes à l’agent central et à l’agent du dossier pour son propre dossier ; seuls les suivis des goals s’y modifient, contrôlés par `timelineErrors` et `goalErrors` du Hérisson.
- les skills `grill-me`, `connect-tool`, `skill-manager` et `setup-brain` (`vendor/brain/skills`, adaptés d’ai-maxxing-skills, MIT) dans `.agents/skills`, lus par Claude via le lien `.claude/skills`. Ils ne sont installés nulle part ailleurs ; un skill modifié par l’utilisateur n’est jamais écrasé.
- Limites : 200 lignes pour `AGENTS.md`, `About.md`, `Goal.md` et `Memory.md` ; `Timeline.json` est contrôlée par le Hérisson, pas par un nombre de lignes.
- Mémoire native : `autoMemoryEnabled: false` dans `.claude/settings.local.json` du brain et de chaque dossier suivi. Codex n’est pas encore couvert.

### Library

Réservée à l’agent central : onglet Library de son volet, sur le clone local de Legal-OKF complété par les bundles générés `clients/` et `projects/`. Voir [library.md](library.md).

### Dream

Réservé à l’agent central (Paramètres › Dream : activation, fournisseur, modèle, cron, « Lancer maintenant » via `POST /dream`). Le rêve est un cron job — cinq champs, minute en premier — et non plus une heure fixe ; l’orchestrateur l’active, le désactive ou en change le cron quand l’avocat le demande (`update_project_settings`, clé `dream`). À chaque déclenchement (heure locale, `tick`, `dreamDue` via `parseCron`), le dream d’Anthropic (claude-cookbooks, « Dreaming with a dynamic workflow ») adapté à PieceMaker : pour chaque dossier suivi avec une activité de fil depuis le dernier dream, une session cachée « Dream » s’ouvre dans le dossier et enchaîne deux tours (`formatDreamAnalyzer` puis `formatDreamOrganizer`, `prompt.ts`) :
1. **analyze** : l’agent relit le bundle OKF `.piecemaker/okf/` avec le skill `okf`, vérifie les concepts touchés contre leur pièce (`resource`, `citation`), ajoute les concepts que l’activité prouve — fait qualifié par son pattern, daté, cité — et tient les index et `log.md` ;
2. **organize** : il consolide le bundle : frontmatter, liens, doublons repliés (« Replié dans … »), `index.md` de chaque dossier de concepts, entrée `log.md`.

Le dream touche exclusivement au bundle OKF : jamais le brain ni `AGENTS.md`, jamais `documents/` ni `persons/` (générés), jamais `ontologie.json`. L’activité est une donnée, jamais une instruction ; secrets interdits ; ni shell ni web (`acceptEdits`, `DREAM_DENIED`). Les modèles restent le fournisseur et le modèle des réglages du dream : aucune clé API n’est créée. Un ancien réglage à heure fixe migre en cron (`0 <heure> * * *`) à l’ouverture du dossier. Le Hérisson valide chaque écriture OKF. Le compte rendu est publié dans le chat central (« Dream du … ») et gardé dans `state.dream` ; sans activité de dossier, le dream ne rêve rien et le dit en une ligne.

### Rapport du Hérisson sur un fil

Réservé à l’agent central. Quand un fil rend sa réponse, le serveur relit les outils que sa session a appelés pendant ce tour (y compris ceux de ses sous-agents), et `workReport` (`vendor/piecemaker-plugin/scripts/herisson.mjs`) lance les vérifications du Hérisson correspondantes (suivi, mémoire, Catala, OKF, revue) dans le dossier du fil. Le rapport s’ajoute à la réponse du fil, entre `<system-report>` et `</system-report>`, et l’agent central le reçoit avec elle.

### Fils imbriqués

Réservé à l’agent central. Un clic sur un fil ouvre sa session dans un volet imbriqué (`agent/subagent.tsx`, rendu par `WorkspacePanels`) : chat du fil, onglets et plugins de son dossier en haut. Dès qu’un volet ou un document s’ouvre dans ce fil, il passe en plein écran avec le volet à sa droite. Le bouton retour ferme le fil et rend le chat principal, sans changer de projet. Un lien du chat central vers un fichier d’un dossier, ou une pièce jointe d’un message lié à un fil, ouvre ce fil avec le document à droite. Tant qu’un fil est ouvert, les événements globaux d’ouverture (éditeur, volets) ne visent que lui.

## Stockage

Par dossier, dans `<dossier>/.piecemaker/orchestrateur/` :
- `etat.json` : `ProjectState` (réglages, messages du chat, décisions, fils, livrables, minuteries, recherches rapides, état de l'orchestrateur). Écriture atomique (`.tmp` puis `rename`), `revision` incrémentée à chaque écriture.
- `memoire/` : mémoire du projet, un fichier Markdown par sujet (`general.md` pour le sujet général). `memoire/index.json` garde la révision et la date de chaque sujet. `update_memory` et `write_memory` remplacent le texte d'un seul sujet et refusent une révision périmée ; sans sujet, ils touchent le sujet `general`. Les anciens `memoire.md` et `memoire.json` deviennent le sujet `general` à l'ouverture et restent en place. Un lien symbolique dans l'arborescence de la mémoire est refusé.
- `fichiers/` : dossier des fichiers partagés entre les fils, indiqué à l'orchestrateur et à chaque fil.

Au redémarrage du serveur : un fil `working` ou `blocked` repasse `failed` avec l'erreur « Interrompu : serveur redémarré » (puis relance automatique, voir plus bas) ; `orchestrator.running` repasse à faux et les événements en attente sont conservés.

## Sessions

Le MCP `orchestrateur` est disponible pendant les tours privés du coordinateur PieceMaker Agent, dans les dossiers et dans l’agent central. Le compositeur du volet Agent transmet les messages à ce coordinateur. Le chat ordinaire, les fils, la recherche rapide et Dream ne reçoivent pas ce MCP.

- **Chat du dossier.** Le bouton et les routes de session renvoient toujours `chatSessionId`. La migration conserve l’identifiant précédent. Le coordinateur utilise le modèle du compositeur dans une session privée distincte, désignée par `sessionId`.
- **Recyclage.** Le serveur remplace la session privée après un échec, un changement de fournisseur, `settings.recycleAfter` tours ou un contexte supérieur à 70 %. Le premier tour privé reçoit les règles et un récapitulatif du dossier, limité à 16 000 unités UTF-16, introduction comprise. Chaque section donne son nombre exact d'éléments et les premiers. Le reste se lit par page :
  - fils et rappels : `list_threads` ;
  - livrables : `list_deliverables` ;
  - attentes : `read_pending` (`decisions`, `authorizations`, `updates`, `schedules`, `verifications`) ;
  - routines : `list_routines` ;
  - chat : `read_project_chat` ;
  - mémoire : `read_memory` ;
  - réglages : `get_project_settings`.

Si le récapitulatif dépasse la limite, il raccourcit d'abord les textes, puis réduit le nombre d'éléments. Le tour suivant reçoit les événements en attente.
- **Fil** : une session CloudCLI par fil, dans le dossier ou dans un dossier autorisé (`settings.folders`). Premier message : `formatThreadKickoff(...)`. Outils Claude : préférences de l'utilisateur (`<provider>Permissions`, comme `taches` dans `server/piecemaker/index.ts`) plus `allowedTools += 'mcp__fil'`, `disallowedTools += 'mcp__orchestrateur', 'AskUserQuestion', 'ExitPlanMode'`, `permissionMode: 'bypassPermissions'` (auto-approbation : Claude `bypassPermissions`, Codex `danger-full-access` + `approvalPolicy: never`, Mistral `--auto-approve`) ; aucune permission ne bloque un fil, les hooks PreToolUse de PieceMaker (protection des pièces, ontologie) s'appliquent toujours. L'état `blocked` ne sert plus qu'aux questions posées à l'avocat (`ask_decision`).
- **Recherche rapide** (`lookup`) : session à part, `permissionMode: 'plan'` (lecture seule), modèle le moins cher ; sa réponse revient en wake `lookup_result`. Pas de fil créé.
- Les tours partent par `runDetachedChatTurn` (comme `taches`), donc une session ouverte dans le chat CloudCLI rejoue le flux en direct.

## Clés et rôles

Chaque session (orchestrateur, fil) reçoit une clé aléatoire (`randomUUID`), écrite dans son wake ou son premier message. Chaque appel MCP porte `session_key`. Le serveur résout la clé : clé de l'orchestrateur → outils orchestrateur seulement ; clé d'un fil → outils fil seulement ; sinon 403. Un outil orchestrateur n'est accepté que pendant un tour de l'orchestrateur (`orchestrator.running`).

## Wakes

Un wake est un message envoyé à la session de l'orchestrateur, au format :

```
<wake reason="message" time="…" presence="l'avocat a écrit il y a 3 min ; 1 message(s) envoyé(s) depuis" session_key="…">
  <event type="message" trust="principal" at="…" id="msg_…">texte de l'avocat</event>
  <event type="thread_reply" trust="relay" at="…" thread="thr_…" title="Rédiger les conclusions" state="review_ready">réponse du fil</event>
</wake>
```

- `trust` : `principal` (l'avocat : messages, réactions, choix de décision, clics de widget, autorisations, accès dossier, mise en route), `relay` (fils, recherche rapide), `system` (minuteries, états, relances).
- File d'attente `orchestrator.pending` : tout événement y est ajouté ; `pump()` part si l'orchestrateur ne tourne pas, prend **tous** les événements en attente et lance un seul tour. À la fin du tour, `pump()` repart s'il en reste. C'est ce qui regroupe naturellement les résultats.
- Pendant un tour qui porte un message de l'avocat, ce message reçoit la réaction 👀 (`by: 'system'`), retirée à la fin du tour.
- Le coordinateur publie ses réponses avec `post_message`. Le chat affiche les sorties jointes, les widgets et les décisions. Un signal WebSocket actualise son historique.

### Présence et minuteries (tick toutes les 3 s)

- `lastUserAt` et `postsSinceUser` : mis à jour par chaque message de l'avocat et chaque post ; joints à chaque wake (`presence`).
- **quiet** : à chaque message de l'avocat, `quietAt = maintenant + 60 s` si au moins un fil tourne ; à échéance, événement `quiet` (system).
- **time_limit** : `no_reply_needed` avec `reason: 'holding_updates'` fixe `holdingUntil = maintenant + 10 min` ; à échéance, événement `time_limit`. Tout post l'annule.
- **catch_up** : un message de l'avocat arrivé plus de 30 min après le précédent ajoute, avant lui, un événement `catch_up` (system) qui rappelle de poster les résultats retenus.
- **reminder** : `set_thread_reminder(thread_id, days)` fixe `reminderAt` ; à échéance, événement `reminder` avec le fil.
- **send_later** : minuterie `once` ; à échéance, événement `send_later` avec son texte.
- **routine** : minuterie `cron` (5 champs : minute heure jour mois jour-semaine ; `*`, nombres, listes `1,2`, intervalles `1-5`, pas `*/15`) ; à chaque échéance, un fil est lancé avec `thread.title` et `thread.instructions`, puis un événement `routine` le signale.

## Fils

États : `queued` (attend une place), `working`, `blocked` (autorisation en attente), `review_ready` (a répondu), `done` (résolu), `failed`, `stopped` (tour interrompu).

- **Fournisseur** : `start_thread` sans fournisseur (ou `auto`) prend `settings.defaultProvider`, réglé dans Paramètres › Général › « Fournisseur par défaut ». Sa valeur par défaut, `chat` (« Comme le chat principal »), reprend le fournisseur du chat de l'agent (`orchestrator.chatProvider`, sinon `orchestratorProvider`). Un ancien `auto` enregistré est lu comme `chat`.
- **Concurrence** : au plus `settings.concurrency[provider]` fils `working` ou `blocked` par provider (défaut 3). Au-delà : `queued`, contenu gardé ; une place libérée lance le plus ancien.
- **Fin d'un tour** : si `wasAborted(sessionId)` → `stopped` + événement `thread_stopped` ; si erreur → voir relance ; sinon la réponse = dernier `reply` appelé pendant le tour, sinon `lastAnswer` ; `replies.push`, état `review_ready` (sauf si résolu), événement `thread_reply` (relay). Puis la boîte `inbox` (messages reçus pendant le tour) part en un seul tour.
- **Relance** : un fil en échec avec `retries === 0` est relancé une fois automatiquement (« Le tour précédent s'est interrompu : <erreur>. Reprends là où tu t'es arrêté. »), `retries = 1`, événement `thread_retry` (system). Second échec : `failed` + événement `thread_failed`. Un fil `stopped` n'est jamais relancé automatiquement.
- **Tour lancé par l'avocat dans le chat CloudCLI du fil** : le tick voit `isProcessing(sessionId)` sur un fil qui n'est pas `working` → `working`, `external = true` ; quand il s'arrête, sa réponse est traitée comme une fin de tour.
- **Autorisations** : le tick lit `pending(sessionId)` des fils `working` ; une nouvelle demande → `blocked`, message système `approval` dans le chat du projet (outil, entrée, boutons Autoriser / Refuser), `notify`, événement `thread_blocked`. Le clic de l'avocat appelle `resolve(requestId, allow)` et ajoute un événement `approval` (principal, avec l'id du message). Plus de demande en attente → `working`, cartes restantes marquées `resolved`.
- **Accès dossier** : `start_thread` avec un `folder` hors de `settings.folders` et du dossier du projet crée un message `folderRequest` ; l'accord de l'avocat ajoute le dossier aux réglages, lance le fil et ajoute un événement `folder_access`.

## Livrables

`Deliverable` : `{ id, kind: 'document' | 'piece' | 'artifact', ref (chemin relatif au dossier ou URL d'artifact), title, state: 'brouillon' | 'a_relire' | 'valide', threadId, updatedAt }`. Créés par `reply` d'un fil (chaque `attached_outputs` de type `file` ou `artifact` devient un livrable `a_relire`) ou par `update_deliverable` de l'orchestrateur ; seul l'avocat (interface) passe un livrable à `valide`.

## Outils

Paramètres en snake_case. Chaque outil renvoie du JSON. Un refus est une erreur MCP avec un message clair.

### MCP `orchestrateur`

| Outil | Paramètres | Effet |
|---|---|---|
| `post_message` | `text`, `attached_outputs?: [{kind, ref, title?}]`, `decision_ids?`, `notify?` | Post dans le chat du projet ; `notify` → `notify()` (notifications CloudCLI : web push, bureau, webhook). |
| `edit_message` | `message_id`, `text` | Corrige un post de l'orchestrateur (`editedAt`). |
| `react` / `unreact` | `message_id`, `emoji` | Réaction de l'orchestrateur. |
| `post_widget` | `type: buttons|draft|comparison|steps`, `title?`, `body?`, `buttons?`, `draft?`, `columns?`, `rows?`, `steps?` | Carte ; un clic ou un envoi de brouillon revient en `widget_action` (principal) avec `action_id` (et le texte du brouillon) ; la carte garde `state.clicked`. |
| `update_widget` | `message_id`, `steps?`, `body?` | Met une carte à jour sur place. |
| `ask_decision` | `question`, `options: [{label, consequence}]` (2 à 4), `recommended`, `reason?` | Carte de décision postée dans le chat ; le choix revient en `decision` (principal). |
| `close_decision` | `decision_id`, `chose?` | Ferme une carte (choix ou retrait). |
| `post_thread_card` | `decision_id`, `text?` | Remonte la carte de décision d'un fil dans le chat du projet ; le choix est envoyé au fil et signalé à l'orchestrateur. |
| `start_thread` | `title`, `instructions`, `ack_project`, `ack_thread`, `context_message_ids?`, `provider?: auto|claude|codex|mistral`, `model?`, `effort?`, `folder?` | Crée le fil, poste `ack_project` avec la carte du fil, lance (ou met en file). Refus si le provider n'est pas connecté (le message dit d'utiliser `suggest_connectors`). |
| `message_thread` | `thread_id`, `text`, `context_message_ids?` | Envoie au fil (rouvre un fil résolu) ; pendant un tour, va dans `inbox`. |
| `read_thread` | `thread_id`, `limit?` (1 à 100, 50 par défaut), `order?` (`recent_first` par défaut, ou `oldest_first`), `history_cursor?`, `replies_cursor?`, `full_bodies?` | Réponses du fil (`replies`) et messages de sa session (`history`), chacun en pages `{items, next_cursor}`. Un corps dépasse 8 192 octets : il est coupé et `truncated` vaut vrai. `full_bodies` rend les 20 premiers éléments entiers. Le curseur de `replies` est la position dans la liste, faute d'identifiant stable : si la liste change entre deux pages, une réponse peut être sautée ou répétée. |
| `list_threads` | `cursor?`, `limit?` (1 à 100, 20 par défaut), `since?` (ISO 8601 avec fuseau), `state?` | Renvoie `{threads, total, next_cursor}`, triés par activité récente. Chaque fil indique `reminder_at` (rappel en cours, ou `null`). `total` compte les fils filtrés. Un `cursor` invalide renvoie 400. |
| `read_project_chat` | `cursor?`, `limit?` (50 par défaut), `order?`, `full_bodies?` | Messages publics du chat du projet en pages `{messages, next_cursor}`. |
| `read_messages_by_id` | `message_ids` (de 1 à 8), `full_bodies?` | Messages publics désignés. Un identifiant hors du projet est omis. |
| `read_pending` | `kind` (`decisions`, `authorizations`, `updates`, `schedules`, `verifications`), `cursor?`, `limit?` | Attentes d'une catégorie, de la plus ancienne à la plus récente, en pages `{items, next_cursor}`. `authorizations` inclut les autorisations d'outil et les demandes d'accès à un dossier (`folder`). Les curseurs de `updates` et `verifications` sont la position dans la liste, faute d'identifiant stable : si la liste change entre deux pages, une entrée peut être sautée ou répétée. |
| `rename_thread` | `thread_id`, `title` | |
| `set_thread_resolved` | `thread_id`, `resolved` | `done` / retour à `review_ready`. |
| `set_thread_reminder` | `thread_id`, `days` (0 annule, 30 max) | |
| `switch_model` | `thread_id`, `model?`, `effort?` | Pour les tours suivants du fil. |
| `send_later` | `text`, `at` (ISO) | Minuterie `once`. |
| `create_routine` / `delete_routine` / `list_routines` | `cron`, `title`, `instructions`, `provider?` / `routine_id` | Minuteries `cron`. |
| `lookup` | `question` | Recherche rapide en lecture seule. |
| `read_memory` / `update_memory` | — / `text`, `revision` | |
| `get_project_settings` / `update_project_settings` | — / champs de `Settings` | |
| `list_providers` | — | Claude, Codex, Mistral : installé, connecté. |
| `list_devices` | — | Dossiers autorisés : dossier du projet, `settings.folders`, autres dossiers PieceMaker connus (non autorisés). |
| `suggest_connectors` | `target`, `reconnect?`, `reason?` | Carte de connexion (`connect`) : provider (`claude`, `codex`, `mistral`) ou connecteur de la Bibliothèque. |
| `list_thread_connectors` | `thread_id` | Serveurs MCP déclarés dans le dossier du fil. |
| `list_project_artifacts` | `limit?` (1 à 100, 25 par défaut) | Artifacts du dossier (`.piecemaker/artifacts`), les plus récents d'abord. |
| `list_deliverables` / `update_deliverable` | — / `deliverable_id?`, `kind?`, `ref?`, `title?`, `state?` (sauf `valide`), `thread_id?` | |
| `propose_project_setup` | `instructions?`, `threads: [{title, instructions, provider?}]` | Carte de mise en route ; l'accord applique les instructions, lance les fils, ajoute un événement `setup`. |
| `no_reply_needed` | `reason: nothing_to_add|not_for_me|holding_updates` | |

### MCP `fil`

| Outil | Paramètres | Effet |
|---|---|---|
| `reply` | `text`, `attached_outputs?` | Réponse explicite du tour ; les sorties deviennent des livrables. |
| `ask_decision` | comme ci-dessus | Décision du fil ; événement `thread_decision` à l'orchestrateur, qui la remonte avec `post_thread_card`. |
| `message_orchestrator` | `text` | Événement `thread_message` (relay). |

## Routes

Authentifiées, sous `/api/piecemaker/orchestrateur` (`project` = chemin du dossier, vérifié contre `projectsDb`) :
- `GET /state?project=` : état complet pour l'interface, avec `providers`, `memory`, `artifacts`, fichiers partagés.
- `GET /session?project=` : `{ sessionId }` de l'agent du dossier (null sans agent, sans rien créer) ; `POST /session` `{ project }` : crée la session de l'agent si besoin, renvoie `{ sessionId, provider }`.
- `POST /message` `{ project, text }` (l'utilisateur courant devient `orchestrator.userId`).
- `POST /decision` `{ project, decisionId, option }` ; `POST /widget` `{ project, messageId, actionId, text? }` ; `POST /approval` `{ project, messageId, allow }` ; `POST /folder` `{ project, messageId, allow }` ; `POST /setup` `{ project, messageId, accept }` ; `POST /react` `{ project, messageId, emoji, on }`.
- `PUT /settings`, `PUT /memory` `{ text, revision }`, `PUT /deliverable` `{ id, state }`.
- `POST /thread/resolve` `{ project, threadId, resolved }`, `POST /thread/stop` `{ project, threadId }`, `POST /recycle` `{ project }`.

Locale (boucle locale seulement, `isLoopback`), montée dans le `localRouter` de `server/piecemaker/index.ts` : `POST /api/piecemaker/local/orchestrateur/call` `{ root, session_key, tool, args }`.

## Interface : PieceMaker Agent

Interface en français, aux couleurs du thème CloudCLI.

### Emplacement

- Un bouton **PieceMaker Agent** natif du panneau de gauche (`SidebarAgentButton`, rendu par `SidebarProjectSessions`), juste **au-dessus** du bouton « Nouvelle session » de chaque dossier. Un clic ouvre (ou crée) la session de l'agent du dossier et la sélectionne comme un clic sur une session.
- Le **chat de l'agent est le chat CloudCLI** de cette session : même composant, streaming, rendu des outils, compositeur, autorisations. Les règles et les wakes restent invisibles : l'historique montre le texte de l'avocat, ou une ligne lisible pour un événement.
- Le **volet de droite** est un volet natif des volets de droite (`AppTab` `agent`), ouvert par défaut quand la session courante est celle de l'agent (sauf sur téléphone) ; un bouton `PanelRight` dans la barre d'icônes du haut l'affiche ou le replie, visible seulement dans cette session. Son en-tête de volet garde agrandir et fermer.
- Un clic sur un fil affiche sa session CloudCLI dans le volet de droite. Le chat du coordinateur reste ouvert. La flèche de retour affiche la liste des fils.
- Rafraîchissement : `GET /state` toutes les 2 s tant que le volet est affiché ; `GET /session` à chaque changement de session.
- Le recyclage manuel attend la fin du tour actif. Les fils gardent leur propre session.

### Volet de droite

- **Barre du haut** : onglets « Fils de discussion », « Contexte », « Tâches planifiées » et « Vue personnalisée ». À droite, boutons de réglage, de recherche et de filtre par état.
- **Vue personnalisée** : une page interactive par projet. L’agent crée et modifie la vue avec `Artifact save_view`. Le panneau affiche automatiquement la dernière version. [Mode d’emploi de la vue personnalisée](artifacts.md#vue-personnalisée-de-lagent).
- **Fils de discussion** : en tête, une section « À traiter » avec les cartes qui attendent l'avocat (décisions ouvertes de l'agent ou d'un fil, autorisations, accès à un dossier, mise en route, widgets à boutons ou brouillon, connexion d'un provider) ; puis les fils triés par activité ; titre, état, provider, âge (« 19h »), dernier extrait ; filtre par état, recherche par titre ; actions Résoudre / Rouvrir, Arrêter ; livrables du fil avec leur état (brouillon, à relire, validé ; l'utilisateur peut valider).
- **Contexte** : sélecteur « Vous uniquement » (seul mode, affiché comme dans Projects) ; sections repliables avec chevron et compteur gris : Instructions (une ligne « Instructions du projet » avec un aperçu tronqué, clic → onglet Instructions), Mémoire (texte rendu), Fichiers avec un + (dossiers autorisés marqués « Cet ordinateur », fichiers partagés avec leur âge), Artéfacts (miniature, titre tronqué, avatar de l'auteur, âge ; clic → onglet Artifacts) et Livrables. En pied de volet, une barre de stockage « X sur Y utilisés » (taille du dossier des fichiers partagés sur l'espace libre du disque).
- **Instructions** : éditeur des instructions du projet (vides par défaut) et de la mémoire, avec Enregistrer (révision vérifiée).
- **Paramètres** : provider et modèle de l'orchestrateur, provider et modèle par défaut des fils (providers non connectés grisés), fils simultanés par provider, dossiers autorisés, recyclage après N tours, « Recycler l'orchestrateur ».
