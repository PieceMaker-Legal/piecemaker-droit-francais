# Inventaire des serveurs MCP et outils PieceMaker

**Le dépôt déclare cinq serveurs MCP par défaut dans les dossiers.** Ils utilisent tous `stdio`; leurs clients peuvent ensuite ajouter ces outils à leur propre interface. Le serveur historique `piecemaker` est retiré des déclarations automatiques. Browser-use est un serveur MCP distinct, lancé à la demande. Hermes fournit un plugin, pas un serveur MCP.

## Méthode de mesure

Je n’ai pas lancé `initialize` et `tools/list` : plusieurs entrées initialisent des magasins ou dépendent de services et identifiants locaux. Les tailles ci-dessous sont donc des **estimations statiques**, pas des mesures runtime.

J’estime le JSON compact sous la forme `name + description + inputSchema`, puis les tokens à environ `caractères / 4`. Les valeurs sont arrondies. Les descriptions longues, en particulier celles des outils Légifrance et orchestrateur, dominent ces tailles. **Les outils à schéma dynamique**, notamment les outils MCP importés par Mistral, n’ont pas de taille fixe dans le dépôt.

## Serveurs MCP

| Nom | Entrée, transport, langage | Déclaration et état | Instructions et ressources |
|---|---|---|---|
| `legifrance` | `server/piecemaker/vendor/mcp/legifrance/server.mjs` lance `scripts/launcher.py`, puis `mcp_stdio_server.py`. Transport stdio; lanceur Node.js, serveur Python. | Déclaré par défaut avec `features`, `artifacts`, `orchestrateur` et `fil`. Déclaration prévue pour Codex, Grok, Cursor, OpenCode, Vibe et Claude. L’autorisation des outils Codex est réglée à `approve`. Sources : [mcp-declaration.ts](../../server/piecemaker/mcp-declaration.ts:10), [mcp-declaration.ts](../../server/piecemaker/mcp-declaration.ts:28). | `initialize` renvoie des instructions différentes selon l’état de connexion. Ressource `resource://dictionnaire-juridique`. Sources : [mcp_stdio_server.py](../../server/piecemaker/vendor/mcp/legifrance/mcp_stdio_server.py:67), [mcp_definitions.py](../../server/piecemaker/vendor/mcp/legifrance/config/mcp_definitions.py:5), [mcp_definitions.py](../../server/piecemaker/vendor/mcp/legifrance/config/mcp_definitions.py:395). |
| `features` | `server/piecemaker/vendor/mcp/features/server.mjs`. Transport stdio; Node.js. | Déclaré par défaut pour les six clients ci-dessus. | Instructions intégrées aux descriptions des outils; pas de ressource MCP déclarée. Source : [server.mjs](../../server/piecemaker/vendor/mcp/features/server.mjs:60). |
| `artifacts` | `server/piecemaker/vendor/mcp/artifacts/server.mjs`. Transport stdio; Node.js. | Déclaré par défaut pour les six clients ci-dessus. | Instructions intégrées aux descriptions des outils; pas de ressource MCP déclarée. Source : [server.mjs](../../server/piecemaker/vendor/mcp/artifacts/server.mjs:35). |
| `orchestrateur` | `server/piecemaker/vendor/mcp/orchestrateur/server.mjs`, relais HTTP vers le service central. Transport MCP stdio; Node.js. | Déclaré par défaut pour les six clients. | Pas de ressource MCP. Les contrats des outils sont les instructions d’usage. Sources : [server.mjs](../../server/piecemaker/vendor/mcp/orchestrateur/server.mjs:23), [client.mjs](../../server/piecemaker/vendor/mcp/orchestrateur/client.mjs:21). |
| `fil` | `server/piecemaker/vendor/mcp/fil/server.mjs`, relais HTTP vers le service central. Transport MCP stdio; Node.js. | Déclaré par défaut pour les six clients. | Pas de ressource MCP. Trois descriptions d’outils font office d’instructions. Source : [server.mjs](../../server/piecemaker/vendor/mcp/fil/server.mjs:5). |
| `piecemaker` | `server/piecemaker/vendor/mcp/piecemaker/server.mjs`. Transport stdio; Node.js. | **Retiré des déclarations automatiques**, mais le serveur reste dans le dépôt pour les clients sans shell. Source : [README.md](../../server/piecemaker/vendor/mcp/README.md:3), [mcp-declaration.ts](../../server/piecemaker/mcp-declaration.ts:36). | Pas de ressource MCP. Les descriptions d’outils donnent leurs consignes. |
| `cloudcli-browser` | `server/modules/browser-use/browser-use-mcp.ts`. Transport stdio vers une API HTTP locale protégée par jeton; TypeScript/Node.js. | **Optionnel** : l’entrée MCP existe, mais Browser est désactivé par défaut. Le service fournit la commande MCP et l’URL locale. Nom historique `cloudcli-browser-use` retiré par le service. Sources : [browser-use.service.ts](../../server/modules/browser-use/browser-use.service.ts:97), [browser-use.service.ts](../../server/modules/browser-use/browser-use.service.ts:166), [browser-use-mcp.ts](../../server/modules/browser-use/browser-use-mcp.ts:38). | Pas de ressource MCP ni d’instructions `initialize`. Les descriptions figurent dans la liste statique des outils. |

La déclaration par défaut passe par `declarePieceMakerServer` au démarrage du serveur PieceMaker. Elle n’ajoute pas le MCP Browser-use : celui-ci dépend de son service et de son réglage. Sources : [index.ts](../../server/piecemaker/index.ts:298), [browser-use/index.ts](../../server/modules/browser-use/index.ts:6).

## Outils et tailles estimées

Les tailles s’appliquent à l’entrée MCP complète, descriptions comprises. Pour les serveurs relayés, chaque outil inclut aussi `session_key`.

### `legifrance` — 7 outils connectés, 1 outil sans identifiants

Sans identifiants PISTE, `tools/list` expose uniquement `connexion`. Avec connexion, il expose les sept outils ci-dessous. Sources : [mcp_stdio_server.py](../../server/piecemaker/vendor/mcp/legifrance/mcp_stdio_server.py:86), [mcp_definitions.py](../../server/piecemaker/vendor/mcp/legifrance/config/mcp_definitions.py:144).

| Outil | But et principaux paramètres | Taille estimée |
|---|---|---:|
| `Search_Jurisprudence` | Recherche Légifrance et Judilibre; `query`, `juridictions`, filtres, dates, pagination. | ≈ 3 600 caractères / 900 tokens |
| `Search_Code` | Recherche dans les codes; `query`, `date`, tri et pagination. | ≈ 1 400 / 350 |
| `consulter_article` | Texte et vigueur d’un article; `article_id`. | ≈ 500 / 125 |
| `consulter_decision` | Texte intégral d’une décision; `text_id`. | ≈ 500 / 125 |
| `Historique_Judiciaire` | Historique procédural et décisions citantes; `text_id`, plafonds de résultats et d’appels API. | ≈ 3 900 / 975 |
| `Tracking_BODACC` | Recherche BODACC par entreprise; `siren`, `type_recherche`. | ≈ 700 / 175 |
| `dictionnaire_juridique` | Consultation du dictionnaire juridique; paramètres selon définition. | ≈ 500 / 125 |
| `connexion` *(sans identifiants)* | Guide la configuration PISTE; paramètre de progression indiqué par le schéma. | ≈ 500 / 125 |

Les descriptions complètes sont dans [mcp_definitions.py](../../server/piecemaker/vendor/mcp/legifrance/config/mcp_definitions.py:149). Le dictionnaire est aussi disponible comme ressource MCP.

### `features` — 3 outils

Source : [server.mjs](../../server/piecemaker/vendor/mcp/features/server.mjs:66).

| Outil | But et paramètres principaux | Taille estimée |
|---|---|---:|
| `Feature` | Catalogue, démarrage guidé, lecture, exécution de commande et ouverture; `action`, `intent`, `name`, `path`, `command`, `args`, `file`. | ≈ 2 300 / 575 |
| `FeatureData` | Lecture et écriture de données des fonctionnalités; `action`, `feature`, `collection`, `doc_id`, `data`, version, requête ou lot. | ≈ 2 500 / 625 |
| `FeatureComments` | Lecture, réponse et résolution des commentaires; `action`, `feature`, `thread_id`, `text`. | ≈ 900 / 225 |

### `artifacts` — 4 outils

Source : [server.mjs](../../server/piecemaker/vendor/mcp/artifacts/server.mjs:72).

| Outil | But et paramètres principaux | Taille estimée |
|---|---|---:|
| `Artifact` | Publication, lecture, liste, suppression, ouverture, versions, modèles et assets; `action`, chemins, URL, métadonnées, capacités. | ≈ 5 000 / 1 250 |
| `ArtifactData` | Données partagées d’un artifact; actions CRUD, requêtes, versions et lots. | ≈ 2 100 / 525 |
| `ArtifactComments` | Commentaires et décisions de revue; action, URL/version, fil et texte. | ≈ 1 100 / 275 |
| `ArtifactTemplates` | Catalogue et gestion des modèles; liste, lecture, exécution, synchronisation, sauvegarde et publication. | ≈ 2 000 / 500 |

### `orchestrateur` — 35 outils

Source : [server.mjs](../../server/piecemaker/vendor/mcp/orchestrateur/server.mjs:23). Le relais ajoute `session_key` à chaque schéma; voir [client.mjs](../../server/piecemaker/vendor/mcp/orchestrateur/client.mjs:34).

`post_message`, `edit_message`, `react`, `unreact`, `post_widget`, `update_widget`, `ask_decision`, `close_decision`, `post_thread_card`, `start_thread`, `message_thread`, `read_thread`, `list_threads`, `rename_thread`, `set_thread_resolved`, `set_thread_reminder`, `switch_model`, `send_later`, `create_routine`, `delete_routine`, `list_routines`, `lookup`, `read_memory`, `update_memory`, `get_project_settings`, `update_project_settings`, `list_providers`, `list_devices`, `suggest_connectors`, `list_thread_connectors`, `list_project_artifacts`, `list_deliverables`, `update_deliverable`, `propose_project_setup`, `no_reply_needed`.

Les champs principaux couvrent messages et pièces jointes, décisions, widgets, fils, rappels, routines, mémoire, réglages, fournisseurs, dossiers et livrables. Les schémas simples sont estimés à **≈ 300–900 caractères**. `post_widget`, `start_thread`, `update_project_settings` et `propose_project_setup` sont plus longs, **≈ 900–2 000 caractères**. La somme estimée du serveur est **≈ 24 000 caractères / 6 000 tokens**.

### `fil` — 3 outils

Source : [server.mjs](../../server/piecemaker/vendor/mcp/fil/server.mjs:5).

| Outil | But et paramètres principaux | Taille estimée |
|---|---|---:|
| `reply` | Répondre dans le fil; texte et livrables joints. | ≈ 500 / 125 |
| `ask_decision` | Demander une décision liée au fil; question, options, recommandation. | ≈ 700 / 175 |
| `message_orchestrator` | Transmettre un message à l’orchestrateur; texte. | ≈ 400 / 100 |

### `piecemaker` legacy — 6 outils, non déclaré par défaut

Source : [server.mjs](../../server/piecemaker/vendor/mcp/piecemaker/server.mjs:181).

| Outil | But et paramètres principaux | Taille estimée |
|---|---|---:|
| `conversion` | Convertir et scanner les pièces; `dossier`, `pieces`, `force`. | ≈ 1 000 / 250 |
| `sql` | Interroger la base du dossier; `requete`. | ≈ 500 / 125 |
| `suivi` | Vérifier ou lire/écrire le suivi; `commande`, `suivi`, `chemin`, `donnees`, `dossier`. | ≈ 1 200 / 300 |
| `afficher` | Ouvrir un fichier ou volet; `fichier`, `volet`, `review`. | ≈ 800 / 200 |
| `tabular_review` | Gérer une analyse ou recherche tabulaire; action et paramètres de projet/recherche. | ≈ 1 600 / 400 |
| `tabular_review_index` | Gérer l’index tabulaire du dossier; action, pièce, date et libellé. | ≈ 1 400 / 350 |

### `cloudcli-browser` — 13 outils MCP optionnels

Le serveur expose les outils ci-dessous dans [browser-use-mcp.ts](../../server/modules/browser-use/browser-use-mcp.ts:71). Les tailles sont estimées sur les définitions de schéma et leurs descriptions.

| Outil | Paramètres principaux | Taille estimée |
|---|---|---:|
| `browser_create_session` | `profileName` facultatif | ≈ 350 / 90 |
| `browser_list_sessions` | aucun | ≈ 170 / 45 |
| `browser_snapshot` | `sessionId` | ≈ 270 / 70 |
| `browser_take_screenshot` | `sessionId` | ≈ 230 / 60 |
| `browser_navigate` | `sessionId`, `url` | ≈ 230 / 60 |
| `browser_click` | `sessionId`, sélecteur, texte ou coordonnées | ≈ 400 / 100 |
| `browser_type` | `sessionId`, `text`, sélecteur, `submit` | ≈ 350 / 90 |
| `browser_fill_form` | `sessionId`, champs | ≈ 400 / 100 |
| `browser_press_key` | `sessionId`, `key` | ≈ 300 / 75 |
| `browser_select_option` | `sessionId`, `selector`, `values` | ≈ 300 / 75 |
| `browser_upload_file` | `sessionId`, chemins absolus, sélecteur facultatif | ≈ 500 / 125 |
| `browser_wait_for` | `sessionId`, texte/URL, délai | ≈ 300 / 75 |
| `browser_tabs` | `sessionId`, action, index, URL | ≈ 300 / 75 |
| `browser_close_session` | `sessionId` | ≈ 220 / 55 |

## Outils Mistral SDK, Hermes, `pm` et skills

Ces éléments ne sont pas des serveurs MCP PieceMaker supplémentaires.

- **Mistral SDK** crée ses outils locaux `Read`, `Write`, `Edit`, `Bash` et `skill`. Il découvre aussi les serveurs configurés dans `.vibe/config.toml` et `.mcp.json`, appelle `tools/list`, puis importe leurs outils avec le préfixe `mcp__<serveur>__<outil>`. Les outils importés reprennent le schéma MCP distant; ils ne constituent pas une copie fixe de l’inventaire. Sources : [tools.ts](../../server/piecemaker/mistral-sdk/tools.ts:19), [tools.ts](../../server/piecemaker/mistral-sdk/tools.ts:90), [tools.ts](../../server/piecemaker/mistral-sdk/tools.ts:135).
- **Hermes** installe un plugin Python nommé `piecemaker`. Il ajoute un outil unique `piecemaker`, avec `outil`, `arguments` et `options`, plus les fonctions Python `commande`, `sql`, `catala` et `suivi`. Le plugin lie l’appel au dossier de session et applique les guards PieceMaker. Il embarque la skill PieceMaker. Sources : [plugin](../../server/piecemaker/hermes/plugin/__init__.py:68), [plugin](../../server/piecemaker/hermes/plugin/piecemaker.py:17), [runtime.ts](../../server/piecemaker/hermes/runtime.ts:34). Taille du schéma `piecemaker` : **≈ 450 caractères / 110 tokens**.
- **CLI `pm`** est lancé par `scripts/pm.mjs`; ce n’est ni un MCP ni un seul outil atomique. Il expose les commandes `check`, `tab`, `dossier`, `tabular_review`, `bordereau`, `suivi_dossiers`, `memoire`, `catala`, `okf`, `docx`, `workflows`. Le serveur `features` peut appeler plusieurs commandes via `Feature.run`. Sources : [pm.mjs](../../server/piecemaker/vendor/skills/Skill-PieceMaker/scripts/pm.mjs:11), [SKILL.md](../../server/piecemaker/vendor/skills/Skill-PieceMaker/SKILL.md:16).
- **Skills** apportent des instructions et références textuelles, pas des schémas d’outil distincts. Mistral les expose en outil dynamique `skill`; Claude, Codex et les autres clients les reçoivent par leurs mécanismes de skills. Le dépôt contient aussi des scripts de skills, dont `pm`, Catala et le validateur OKF.

## Totaux par serveur et scénario

Ces totaux comptent les outils exposés, pas les outils que le modèle choisit effectivement d’afficher dans son contexte.

| Scénario | Serveurs et outils | Total estimé |
|---|---|---:|
| **Session de dossier standard, Légifrance connecté** | `legifrance` 7 + `features` 3 + `artifacts` 4 + `orchestrateur` 35 + `fil` 3 | **52 outils** |
| **Session sans identifiants Légifrance** | `connexion` 1 + `features` 3 + `artifacts` 4 + `orchestrateur` 35 + `fil` 3 | **46 outils** |
| **Coordinateur seul** | `orchestrateur` 35; ajouter `fil` 3 dans le contexte d’un fil | **35 ou 38 outils** |
| **Tout chargé, cas connecté** | cinq serveurs par défaut 52 + Browser-use 13 + outils locaux Mistral 4 + `skill` 1 + plugin Hermes 1 | **71 outils connus**, plus les serveurs MCP tiers dynamiquement importés |

Le total « tout chargé » suppose que Mistral voit tous les MCP du dossier, que le skill Mistral est disponible, et que Browser-use et Hermes sont activés. Les outils importés en double dans plusieurs contextes ne sont pas dédupliqués. `piecemaker` legacy ajouterait six outils seulement s’il était lancé manuellement.

## Chevauchements et fusions possibles

- **`features.Feature.run` et `pm`** se recouvrent : `Feature.run` expose des commandes `pm` par fonctionnalité; la CLI permet les mêmes opérations depuis un shell ou un autre outil. `Feature.quickstart` et `Feature.read` ajoutent catalogue et instructions.
- **`piecemaker` legacy et `features`** se recouvrent sur conversion, suivi, affichage et tabular review. Le README et la déclaration indiquent que `pm` et `features` ont remplacé le serveur historique dans le parcours standard : [README.md](../../server/piecemaker/vendor/mcp/README.md:3).
- **`FeatureData` / `ArtifactData`** partagent un contrat CRUD proche, avec pagination, requêtes, écritures conditionnelles et lots. Fusionner leur moteur ou normaliser leur interface pourrait réduire le doublon; leurs données et capacités restent différentes.
- **`FeatureComments` / `ArtifactComments`** offrent lecture, réponse et résolution de fils. Artifact ajoute l’annotation et la revue par version.
- **`orchestrateur` / `fil`** partagent le relais, `session_key`, pièces jointes et décisions. Ils ont des rôles et des permissions distincts : projet central d’un côté, agent de fil de l’autre. Une fusion du transport paraît possible; une fusion fonctionnelle risque de brouiller ces rôles.
- **Hermes `piecemaker` et `pm`** convergent vers la même CLI via un pont, plutôt que vers le MCP legacy. C’est une intégration de fournisseur parallèle, pas un doublon de protocole.
- **Browser-use et `afficher`** touchent tous deux à la navigation ou à l’affichage, mais Browser-use pilote un navigateur; `afficher` ouvre le volet PieceMaker. Leurs fonctions ne se substituent pas.

**Non vérifié :** mesures runtime MCP et tailles exactes après sérialisation par le SDK. **Risque d’écart :** les descriptions ou outils Légifrance peuvent varier selon les identifiants disponibles; les outils Mistral importés varient selon les MCP configurés.