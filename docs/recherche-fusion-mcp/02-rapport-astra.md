**Je recommande un MCP PieceMaker unique, avec un catalogue commun et trois profils : dossier, fil et coordinateur.** La découverte doit rester progressive. Le code mode doit être une optimisation facultative.

La meilleure solution combine deux modes d’exposition :

- **Outils natifs**, pour les clients qui savent déjà différer leur chargement.
- **Méta-outils compacts**, pour les clients qui chargent tous les schémas.

**Fusionner les cinq serveurs sans changer leur exposition économiserait peu de tokens.** Le gain vient du filtrage par rôle, du chargement des seuls contrats utiles et de résultats plus courts.

Ce rapport décrit l’état documenté **au 10 décembre 2026**. Les recommandations sont proposées, sans modification du dépôt.

# 1. Ce que l’inventaire et le code permettent d’établir

J’ai commencé par [l’inventaire Luna](../../docs/recherche-fusion-mcp/01-inventaire-luna.md). J’ai ensuite vérifié les points qui déterminent l’architecture.

Les tailles de Luna restent des **estimations statiques**, calculées avec environ quatre caractères par token. Elles ne mesurent pas les requêtes réellement envoyées aux modèles.

## 1.1. Les cinq serveurs forment déjà trois ensembles

| Ensemble | Serveurs actuels | Observation |
|---|---|---|
| Travail dans le dossier | `features`, `artifacts` | Catalogue, commandes, données, commentaires et publications. |
| Recherche juridique | `legifrance` | Moteur Python autonome, avec connexion PISTE et ressources. |
| Coordination | `fil`, `orchestrateur` | Même relais HTTP, avec permissions différentes. |

Les cinq serveurs sont déclarés dans [mcp-declaration.ts:28](../../server/piecemaker/mcp-declaration.ts:28). Leur configuration est propagée aux clients depuis la même fonction.

**Attention au nom du futur serveur :** `piecemaker` figure actuellement parmi les serveurs retirés automatiquement. Réutiliser ce nom impose de modifier cette règle. Voir [mcp-declaration.ts:36](../../server/piecemaker/mcp-declaration.ts:36).

## 1.2. Les points décisifs dans le code

| Constat vérifié | Conséquence pour la fusion |
|---|---|
| `fil` importe déjà `createRelayServer` depuis `orchestrateur`. [fil/server.mjs:3](../../server/piecemaker/vendor/mcp/fil/server.mjs:3) | Fusionner leur façade est simple. Réécrire leur transport serait inutile. |
| Tous les appels relayés utilisent `/api/piecemaker/local/orchestrateur/call`. [client.mjs:21](../../server/piecemaker/vendor/mcp/orchestrateur/client.mjs:21) | Le service métier commun existe déjà. |
| Le service déduit le propriétaire depuis `session_key`, puis choisit `threadCall` ou `orchestratorCall`. [service.ts:1004](../../server/modules/piecemaker-orchestrateur/service.ts:1004) | La clé, et non le nom du MCP, doit rester la frontière d’autorisation. |
| `Feature.run` appelle déjà `pmArgv`, puis le script `pm`. [features/server.mjs:93](../../server/piecemaker/vendor/mcp/features/server.mjs:93) | Conserver ce chemin évite un second moteur d’exécution. |
| Le catalogue Features vient de `herisson.json`. [catalogue.mjs:6](../../server/piecemaker/vendor/mcp/features/catalogue.mjs:6) | Réutiliser cette source pour les commandes et les références aux skills. |
| Artifacts importe déjà le magasin de Features. [artifacts/server.mjs:9](../../server/piecemaker/vendor/mcp/artifacts/server.mjs:9) | Une partie de la mutualisation existe. Ne pas fusionner les données pour économiser des schémas. |
| Mistral parcourt toutes les pages de `tools/list` et importe chaque définition. [tools.ts:174](../../server/piecemaker/mistral-sdk/tools.ts:174) | La pagination MCP ne réduit pas son contexte. |
| Mistral transmet ensuite tous les outils autorisés à chaque `chat.stream`. [runtime.ts:215](../../server/piecemaker/mistral-sdk/runtime.ts:215) | Ce client est la première cible du mode compact. |
| Le vérificateur de citations reconnaît les noms terminant par `consulter_article` ou `consulter_decision`. [citation-turn.ts:20](../../server/piecemaker/harness/citation-turn.ts:20) | Un outil générique `execute` masquerait ces lectures sans adaptation du suivi. |
| Le guard de recherche reconnaît `mcp__…legifrance…__Search_…`. [guard-legal-search.mjs:8](../../server/piecemaker/vendor/piecemaker-plugin/scripts/guard-legal-search.mjs:8) | Renommer ou encapsuler les recherches peut contourner involontairement ce contrôle. |

## 1.3. Deux corrections à apporter à la lecture de l’inventaire

**Browser-use expose 14 outils, pas 13.** La liste comprend bien `browser_close_session`, après les treize précédents. Voir [browser-use-mcp.ts:73](../../server/modules/browser-use/browser-use-mcp.ts:73) et [browser-use-mcp.ts:227](../../server/modules/browser-use/browser-use-mcp.ts:227).

Le scénario « tout chargé » mélange aussi plusieurs environnements : Mistral, Hermes et Browser-use. Il ne représente pas une requête réelle démontrée. **La base pertinente est donc le catalogue standard de 52 outils**, puis chaque profil réellement utilisé.

# 2. État de l’art : les mécanismes à distinguer

## 2.1. Sept méthodes, avec des effets différents

| Méthode | Ce qu’elle réduit | Limite | Usage recommandé |
|---|---|---|---|
| Passerelle unique | Configuration et connexions | Les mêmes schémas peuvent rester chargés | Socle de la fusion |
| Filtrage par profil | Outils inutiles au rôle | Nécessite une autorisation réelle | Immédiat |
| Recherche native d’outils | Schémas présents dans le contexte | Dépend du client et du modèle | Prioritaire lorsque vérifiée |
| Recherche puis appel générique | Surface initiale, indépendamment du client | Moins de contrôle natif par opération | Repli portable |
| Code mode | Résultats intermédiaires et tours de modèle | Sandbox, permissions et traçabilité | Après les premiers gains |
| Skills progressifs | Instructions métier chargées inutilement | Ne remplacent pas les permissions | Complément du catalogue |
| Pagination et cache | Transferts et redécouvertes | Ne garantissent aucune économie de contexte | Optimisation du protocole |

Il faut mesurer séparément :

1. Les octets échangés entre client et MCP.
2. Les définitions effectivement montrées au modèle.
3. Les résultats d’outils conservés dans la conversation.
4. Les tokens facturés, avec leur statut de cache.
5. Le nombre de tours nécessaires pour terminer la tâche.

Une baisse du premier nombre ne prouve pas une baisse du quatrième.

## 2.2. Anthropic : recherche d’outils et exécution de code

L’article du 4 novembre 2025 propose de présenter les outils comme des interfaces de code découvrables. Le programme charge les interfaces utiles, enchaîne les appels et filtre les résultats avant leur retour au modèle.

L’exemple publié passe de **150 000 à 2 000 tokens**, soit **98,7 %** de réduction. C’est un exemple Anthropic, pas une prévision pour PieceMaker. [Anthropic — Code execution with MCP](https://www.anthropic.com/research/code-execution-with-mcp)

Le mécanisme `defer_loading` répond à un autre problème : le client transmet un catalogue à l’API, mais le modèle ne charge que les définitions recherchées. Les résultats de recherche deviennent des outils utilisables grâce au client et à l’API. Un serveur MCP ordinaire ne peut pas produire seul cet effet. [Anthropic — Advanced tool use](https://www.anthropic.com/research/advanced-tool-use)

**Conséquence :** ne pas ajouter simplement `defer_loading: true` aux réponses MCP. Ce champ appartient aux intégrations qui le comprennent.

## 2.3. Cloudflare : deux variantes à ne pas confondre

Cloudflare expose une grande API avec deux outils : `search` et `execute`. L’annonce de février 2026 indique environ **1 000 tokens**, contre **1,17 million** pour une exposition exhaustive équivalente. [Cloudflare — Code Mode MCP](https://blog.cloudflare.com/code-mode-mcp/)

La documentation actuelle distingue toutefois :

- Un outil `code` dont la description contient les types de tous les outils.
- Une paire `search` / `execute`, qui garde le grand catalogue hors contexte.

**Un seul outil peut donc encore contenir une description énorme.** Pour PieceMaker, seule la seconde logique répond pleinement au besoin de découverte progressive. La documentation qualifie encore ce code mode d’expérimental. [Cloudflare — Build a Code Mode MCP server](https://developers.cloudflare.com/agents/model-context-protocol/guides/build-codemode-mcp-server/)

Cloudflare documente aussi la découverte typée et la suspension d’un programme avant un appel soumis à approbation. Cela confirme qu’un code mode utile doit conserver les contrôles de chaque opération. [Cloudflare — MCP tools with Code Mode](https://developers.cloudflare.com/agents/tools/codemode/mcp/)

## 2.4. Passerelles et toolsets dynamiques

Trois approches sont particulièrement pertinentes :

| Approche | Apport | Décision pour PieceMaker |
|---|---|---|
| Cloudflare MCP Portals | Point HTTP unique, sélection des outils, alias, politiques et code mode | Référence d’architecture ; pas nécessaire pour une application locale |
| Docker Dynamic MCP | Recherche, ajout et retrait de serveurs pendant une session | Trop de gestion de serveurs pour cinq composants déjà embarqués |
| FastMCP Tool Search | Recherche, proxy d’appel et outils toujours visibles | Très proche du contrat compact proposé |

Les portails Cloudflare montrent comment séparer agrégation et politiques. Ils ne prennent pas en charge les serveurs amont dont le code mode est déjà activé : **empiler les couches de code mode n’est pas une stratégie universelle**. [Cloudflare — MCP Portals](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/)

Docker expose notamment `mcp-find`, `mcp-add`, `mcp-remove` et `mcp-exec`. Cette découverte dynamique reste expérimentale. PieceMaker n’a pas besoin de permettre à l’agent d’installer ses propres serveurs pour découvrir ses fonctions internes. [Docker — Dynamic MCP](https://docs.docker.com/ai/mcp-catalog-and-toolkit/dynamic-mcp)

FastMCP fournit déjà recherche lexicale, classement BM25 et proxy `call_tool`. Le proxy respecte le filtrage du catalogue et refuse les appels récursifs aux méta-outils. **Ce modèle est réutilisable sans adopter tout FastMCP.** [FastMCP — Tool Search](https://gofastmcp.com/docs/servers/transforms/tool-search)

## 2.5. La spécification MCP récente change certaines hypothèses

La page `latest` consultée renvoie à **MCP 2026-07-28**.

Cette révision supprime la session au niveau du protocole et le handshake classique. Elle introduit notamment `server/discover`, des métadonnées par requête et `subscriptions/listen`. Les états métier persistants utilisent des identifiants explicites. [MCP — Changements 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog)

Les points utiles pour cette fusion sont les suivants :

| Élément | Portée réelle |
|---|---|
| `tools.listChanged` | Annonce que le catalogue peut changer. |
| `notifications/tools/list_changed` | Signale une invalidation ; ne réalise pas une recherche d’outils. |
| `tools/list` | Doit présenter un catalogue déterministe. Il peut dépendre des autorisations, pas d’un état implicite de connexion. |
| `outputSchema` | Décrit et permet de valider le résultat structuré. |
| `structuredContent` | Transporte le résultat structuré ; ne garantit pas sa consommation par le modèle. |

La révision actuelle prévoit les notifications de catalogue sur les abonnements correspondants. **Un appel `activate_toolset` qui modifie seulement la liste de sa connexion ne constitue donc pas une base portable.** [MCP — Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

La pagination découpe les réponses avec un curseur opaque. Un client peut parcourir toutes les pages immédiatement, comme le fait Mistral ici. [MCP — Pagination](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination)

Les champs `ttlMs` et `cacheScope` organisent le cache. Un catalogue filtré par autorisation doit rester privé à ce contexte d’autorisation. Ce cache ne remplace jamais le contrôle effectué lors de l’appel. [MCP — Caching](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching)

**Le dépôt n’utilise pas encore ce protocole récent :**

- Le SDK MCP installé annonce `2025-11-25` comme version maximale. [types.js:2](../../node_modules/@modelcontextprotocol/sdk/dist/esm/types.js:2)
- Le serveur Python annonce seulement `2024-11-05` et `2025-06-18`. [mcp_stdio_server.py:67](../../server/piecemaker/vendor/mcp/legifrance/mcp_stdio_server.py:67)

**La fusion et la migration du protocole doivent rester deux étapes distinctes.**

# 3. Support réel par client

« Documenté » signifie ici confirmé par une documentation officielle ouverte ou par le code source. Cela ne signifie pas testé dans une session utilisateur.

| Client | Support établi | Recommandation |
|---|---|---|
| **Claude Agent SDK** | La documentation actuelle active Tool Search par défaut, avec des exceptions selon les modèles et les plateformes. `auto` conserve le seuil de 10 %. | Exposer les outils natifs du profil. Éviter une seconde recherche générique systématique. |
| **Codex** | Le code de la version `0.170.0` possède l’exposition différée et des modes d’exécution de code. Leur activation dépend du modèle et des politiques. | Utiliser les capacités natives après vérification de la requête effective et du suivi des appels. |
| **Cursor** | Découverte dynamique des descriptions MCP documentée depuis janvier 2026. | Exposer un catalogue natif propre et filtré. |
| **OpenCode** | La documentation V2 indique un code mode activé par défaut pour les MCP. | Utiliser les outils natifs amont. Vérifier la version du client et migrer son format de configuration séparément. |
| **Grok Build** | MCP local et distant documentés. Les pages ouvertes ne démontrent pas un équivalent universel de `defer_loading`. | Mode compact par défaut, jusqu’à mesure contraire. |
| **Mistral Vibe CLI** | MCP, filtres d’outils, cache et rafraîchissement du catalogue documentés. Le chargement différé des schémas dans le contexte n’est pas établi par ces pages. | Mode compact pour les catalogues volumineux. |
| **SDK Mistral utilisé par PieceMaker** | Le code local importe puis transmet tous les outils autorisés. | Mode compact en priorité. Gain directement vérifiable. |
| **Mistral Agents SDK actuel** | Documentation d’un accès MCP HTTP et de modes `direct`, `programmatic`, `both`. | Ne pas confondre ce runtime avec l’intégration JavaScript actuelle de PieceMaker. |

### Claude Agent SDK

La documentation précise que les outils découverts restent disponibles jusqu’à la compaction des messages correspondants. Chaque recherche ajoute un aller-retour. Pour un petit catalogue, l’exposition directe peut être plus rapide. [Claude Agent SDK — Tool Search](https://code.claude.com/docs/en/agent-sdk/tool-search)

Le dépôt utilise `@anthropic-ai/claude-agent-sdk ^0.3.327`. Les types installés comprennent `alwaysLoad`. Il existe donc un point d’intégration réel, pas seulement une possibilité théorique. [package.json:186](../../package.json:186), [sdk.d.ts:1302](../../node_modules/@anthropic-ai/claude-agent-sdk/sdk.d.ts:1302)

### Codex

Dans le tag correspondant à la dépendance locale, `append_mcp_tools` choisit explicitement entre `Deferred` et `Direct`. Le plan d’outils traite également `CodeMode` et `CodeModeOnly`. [Codex 0.170.0 — Exposition MCP](https://raw.githubusercontent.com/openai/codex/rust-v0.170.0/codex-rs/core/src/mcp_tool_exposure.rs), [Codex 0.170.0 — Plan d’outils](https://raw.githubusercontent.com/openai/codex/rust-v0.170.0/codex-rs/core/src/tools/spec_plan.rs)

Il faut distinguer cela de `tool_search` dans l’API Responses. Cette API documente `defer_loading` et les espaces de noms, mais ne prouve pas leur activation dans chaque session Codex. [OpenAI — Tool Search](https://developers.openai.com/api/docs/guides/tools-tool-search)

**Je ne recommande pas d’ajouter d’anciens drapeaux Codex trouvés dans des articles.** La documentation actuelle mentionne plusieurs réglages retirés. [Codex — Configuration](https://learn.chatgpt.com/docs/config-file/config-reference)

### Cursor

Cursor documente une synchronisation des descriptions MCP vers des fichiers consultés à la demande. L’étude publiée rapporte **46,9 % de tokens totaux en moins**, sur les exécutions utilisant MCP, avec une forte variance. [Cursor — Dynamic context discovery](https://cursor.com/blog/dynamic-context-discovery)

L’article de septembre 2026 confirme cette orientation. [Cursor — Improved token efficiency](https://prod.cursor.com/blog/improved-token-efficiency)

Lors de cette recherche, l’ancienne URL documentaire Cursor redirigeait vers Grok Build. Je distingue donc les publications Cursor et la documentation actuelle Grok, sans supposer un comportement identique partout.

### OpenCode

La documentation V2 utilise `mcp.servers`, `disabled` et `codemode`. Elle prévoit aussi la négociation du protocole récent et un repli vers le protocole classique. [OpenCode — MCP servers](https://opencode.ai/docs/mcp-servers/)

Le dépôt écrit encore `mcp.<nom>` avec `enabled`. Voir [connector-installation.ts:147](../../server/piecemaker/library/connector-installation.ts:147) et [connector-installation.ts:271](../../server/piecemaker/library/connector-installation.ts:271).

**C’est une divergence concrète à traiter selon la version installée.** Il ne faut pas injecter silencieusement le format V2 dans les configurations V1.

### Grok et Mistral

Grok Build distingue sa fenêtre d’agents, configurée en JSON, et son interface terminal, configurée en TOML. Le support MCP ne démontre pas à lui seul une économie de tokens. [Grok Build — MCP terminal](https://docs.grok.com/build/features/mcp-servers), [Grok Build — MCP agents](https://docs.grok.com/build/agents-window/mcp)

Vibe documente un cache des outils et leur rafraîchissement en arrière-plan. Sa recherche dans `/mcp` est une fonction d’interface ; elle ne prouve pas une recherche native effectuée par le modèle. [Mistral Vibe — MCP servers](https://docs.mistral.ai/vibe/code/cli/mcp-servers)

Le nouvel Agents SDK Mistral documente, lui, la découverte et l’appel programmatique. PieceMaker utilise actuellement `@mistralai/mistralai` et sa propre boucle `chat.stream`. Les deux intégrations doivent être évaluées séparément. [Mistral Agents — Connectors and MCP](https://docs.mistral.ai/studio/agents/reference/connectors-and-mcp), [runtime.ts:226](../../server/piecemaker/mistral-sdk/runtime.ts:226)

# 4. Architecture cible

## 4.1. Une façade, un registre, les moteurs existants

```mermaid
%%{init: {"theme":"base","themeVariables":{"background":"#0a0a0b","primaryColor":"#161618","primaryTextColor":"#f7f7f8","primaryBorderColor":"#8c8c93","lineColor":"#8c8c93"}}}%%
flowchart TB
    C["Clients IA"] --> M["MCP PieceMaker unique"]
    M --> P["Contexte autorisé<br/>dossier · fil · coordinateur"]
    P --> N["Exposition native"]
    P --> D["Découverte compacte"]
    N --> R["Registre commun et contrôles"]
    D --> R
    R --> F["Features et CLI pm"]
    R --> A["Artifacts"]
    R --> O["Service fil / orchestrateur"]
    R --> L["Légifrance Python<br/>démarrage à la demande"]
```

**Un MCP unique ne signifie pas un processus unique.**

Je conserverais :

- Une entrée MCP `stdio` côté client.
- Un registre commun des opérations.
- Les moteurs Node existants.
- Le serveur Python Légifrance comme composant interne.
- Le service central de coordination existant.

Une première passerelle peut relayer les serveurs actuels. Ensuite, les composants Node peuvent partager un processus, sans changer les contrats métier.

## 4.2. Où placer les ajouts

La séparation proposée respecte les dossiers PieceMaker :

| Emplacement proposé | Responsabilité |
|---|---|
| `server/modules/piecemaker-mcp/` | Catalogue, profils, autorisation, découverte et routage |
| `server/modules/piecemaker-mcp/index.ts` | Interface publique minimale |
| `server/piecemaker/vendor/mcp/unified/server.mjs` | Lanceur `stdio`, sans logique métier |
| Répertoires MCP existants | Adaptateurs et compatibilité pendant la migration |

Ces chemins sont **proposés**, pas créés.

Le registre ne doit pas devenir une copie manuelle de tous les schémas :

- Les définitions Node doivent provenir des mêmes objets que les outils actuels.
- Les commandes Features doivent reprendre `herisson.json` et `pmArgv`.
- Les schémas Python doivent provenir de Légifrance.
- Les résumés de navigation peuvent être courts, sans remplacer les contrats complets.

Les fabriques actuelles ouvrent des magasins dès `createServer`. Il faut donc séparer les métadonnées de leur initialisation avant de construire un catalogue sans effets de bord. Voir [features/server.mjs:60](../../server/piecemaker/vendor/mcp/features/server.mjs:60) et [artifacts/server.mjs:34](../../server/piecemaker/vendor/mcp/artifacts/server.mjs:34).

## 4.3. Trois profils, choisis par le runtime

| Profil | Catalogue accessible par défaut | Exclusions |
|---|---|---|
| **Dossier** | Features, Artifacts, consultation juridique et recherches selon les règles existantes | Coordination globale |
| **Fil** | Profil dossier, réponse du fil, décision du fil, message au coordinateur | Création ou administration d’autres fils |
| **Coordinateur** | Messages, fils, décisions, routines, mémoire, réglages et livrables | Modification directe des pièces et production métier dans les dossiers |

Le coordinateur continue à déléguer le travail de fond. Cette séparation correspond déjà aux instructions présentes dans [prompt.ts:20](../../server/modules/piecemaker-orchestrateur/prompt.ts:20).

**Le profil ne doit jamais être un argument libre de l’outil.** Un agent ne doit pas obtenir des droits en envoyant `"profile": "coordinateur"`.

Le runtime doit établir le contexte autorisé. Chaque appel doit ensuite vérifier :

- L’identité de la session.
- Le dossier autorisé.
- Le rôle effectif.
- L’opération demandée.
- Les contraintes métier.

Les configurations partagées du dossier ne doivent pas être réécrites à chaque changement de rôle. Les sessions fil et coordinateur ont besoin d’un contexte propre.

Pour un client externe sans liaison de session vérifiable, le profil par défaut reste **dossier**.

# 5. Contrat de découverte progressive

## 5.1. Une navigation courte et prévisible

Je recommande trois niveaux :

1. **Orientation** : domaines et capacités en quelques lignes.
2. **Recherche** : trois à cinq opérations pertinentes.
3. **Contrat** : paramètres, résultat, préconditions et exemple de l’opération choisie.

Le domaine sert de repère :

| Domaine | Contenu |
|---|---|
| `case` | Pièces, conversion, SQL, index, suivi, Catala, Word |
| `artifacts` | Pages, documents publiés, modèles, données et commentaires |
| `legal` | Recherche, consultation, historique, dictionnaire et connexion |
| `thread` | Réponse, décision et remontée au coordinateur |
| `project` | Coordination, mémoire, routines et livrables |

Les premières descriptions doivent contenir les mots de l’utilisateur : « échéance », « pièce », « commentaire », « décision », « publier ».

**Commencer par une recherche lexicale locale.** Pour quelques dizaines d’outils, une base vectorielle et un appel de modèle supplémentaire seraient difficiles à justifier.

Les alias de navigation peuvent rapprocher « échéances » et « suivi ». Ils ne doivent jamais réécrire les termes d’une recherche juridique.

## 5.2. Quatre méta-outils

Je propose :

- `pm_search` : trouver une opération.
- `pm_describe` : obtenir son contrat.
- `pm_read` : exécuter une opération sans modification métier.
- `pm_act` : exécuter une opération avec effet.

Cette séparation lecture/action est nécessaire ici. Le mode plan Mistral filtre déjà les outils selon `readOnlyHint`. Un `pm_call` universel serait soit trop permissif, soit entièrement indisponible en lecture seule. [tools.ts:182](../../server/piecemaker/mistral-sdk/tools.ts:182), [runtime.ts:193](../../server/piecemaker/mistral-sdk/runtime.ts:193)

Voici les **schémas proposés pour la cible**, après établissement du contexte de session par le runtime :

```json
[
  {
    "name": "pm_search",
    "description": "Trouver les opérations PieceMaker autorisées. Sans requête, présenter les domaines disponibles.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": { "type": "string", "maxLength": 300 },
        "domain": {
          "type": "string",
          "enum": ["case", "artifacts", "legal", "thread", "project"]
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 8,
          "default": 5
        },
        "cursor": { "type": "string" }
      },
      "additionalProperties": false
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "openWorldHint": false
    }
  },
  {
    "name": "pm_describe",
    "description": "Lire le contrat exact et les préconditions de une à trois opérations autorisées.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "operations": {
          "type": "array",
          "items": { "type": "string", "minLength": 1 },
          "minItems": 1,
          "maxItems": 3,
          "uniqueItems": true
        }
      },
      "required": ["operations"],
      "additionalProperties": false
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "openWorldHint": false
    }
  },
  {
    "name": "pm_read",
    "description": "Exécuter une opération autorisée sans modification métier. Respecter son contrat.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "operation": { "type": "string", "minLength": 1 },
        "arguments": {
          "type": "object",
          "additionalProperties": true
        }
      },
      "required": ["operation", "arguments"],
      "additionalProperties": false
    },
    "annotations": {
      "readOnlyHint": true,
      "destructiveHint": false,
      "openWorldHint": true
    }
  },
  {
    "name": "pm_act",
    "description": "Exécuter une opération autorisée avec effet, selon son contrat et les permissions de la session.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "operation": { "type": "string", "minLength": 1 },
        "arguments": {
          "type": "object",
          "additionalProperties": true
        }
      },
      "required": ["operation", "arguments"],
      "additionalProperties": false
    },
    "annotations": {
      "readOnlyHint": false,
      "destructiveHint": true,
      "openWorldHint": true
    }
  }
]
```

`arguments` reste ouvert uniquement dans le schéma extérieur. **Le serveur doit valider son contenu contre le schéma exact de l’opération.**

Le serveur doit aussi refuser :

- Une écriture appelée via `pm_read`.
- Une opération absente du profil.
- Un appel récursif aux méta-outils.
- Une action contournant ses paramètres fixés.
- Un changement de dossier ou de rôle injecté dans `arguments`.

Pendant la transition, les outils de coordination conservent leur `session_key` actuelle. Sa suppression du contexte modèle exige une liaison fiable avec le runtime, incluant la rotation des clés.

## 5.3. Résultats de recherche et contrats

`pm_search` doit retourner seulement :

```json
{
  "catalog_version": "v1",
  "items": [
    {
      "operation": "artifacts.list",
      "summary": "Lister les artifacts du dossier.",
      "effect": "read",
      "available": true
    }
  ],
  "next_cursor": null
}
```

`pm_describe` retourne, pour chaque opération :

- Le schéma d’entrée exact.
- Le schéma de sortie disponible.
- Les contraintes importantes.
- Un exemple fictif.
- Les références aux instructions complémentaires.
- L’état de disponibilité et son éventuelle cause.

Les opérations connues peuvent être appelées directement. Il ne faut pas imposer `search → describe` à chaque répétition.

Si les mesures montrent trop d’allers-retours, `pm_search` pourra retourner le contrat d’une correspondance exacte. Cette optimisation vient après le parcours simple.

## 5.4. Un résultat structuré commun, sans énorme union

Pour `pm_read` et `pm_act`, l’enveloppe peut rester petite :

```json
{
  "type": "object",
  "properties": {
    "operation": { "type": "string" },
    "data": {},
    "truncated": { "type": "boolean" },
    "next_cursor": { "type": ["string", "null"] }
  },
  "required": ["operation", "data", "truncated"],
  "additionalProperties": false
}
```

Le contrat métier précis reste attaché à l’opération dans le catalogue. Le serveur valide les deux niveaux.

**Ne pas placer les sorties de toutes les opérations dans un gigantesque `oneOf`.** Cela réintroduirait le coût évité à l’entrée.

Les erreurs d’exécution doivent conserver `isError: true`. Les blocs MCP utiles, notamment ressources et images, doivent être préservés.

Actuellement, le relais orchestration renvoie seulement du texte JSON. Mistral privilégie aussi `content` avant `structuredContent`. Ajouter `outputSchema` seul ne rendrait donc pas les sorties automatiquement économes. [client.mjs:31](../../server/piecemaker/vendor/mcp/orchestrateur/client.mjs:31), [tools.ts:187](../../server/piecemaker/mistral-sdk/tools.ts:187)

# 6. Les fusions à faire — et leurs limites

## 6.1. Fusionner fil et orchestrateur dans la façade

Le service distingue déjà leurs droits. Le fil dispose seulement de trois opérations, avec un refus explicite pour les autres. [service.ts:767](../../server/modules/piecemaker-orchestrateur/service.ts:767)

Je conserverais des identifiants distincts :

| Identifiant logique proposé | Opération actuelle |
|---|---|
| `thread.reply` | `fil.reply` |
| `thread.ask_decision` | `fil.ask_decision` |
| `thread.message_coordinator` | `fil.message_orchestrator` |
| `project.post_message` | `orchestrateur.post_message` |
| `project.ask_decision` | `orchestrateur.ask_decision` |
| `project.start_thread` | `orchestrateur.start_thread` |

Les deux décisions peuvent partager leur schéma et leur implémentation. Leur portée reste différente.

Il faut ensuite adapter les permissions actuellement fondées sur les préfixes :

- Coordinateur : [service.ts:300](../../server/modules/piecemaker-orchestrateur/service.ts:300).
- Fil : [service.ts:445](../../server/modules/piecemaker-orchestrateur/service.ts:445).
- Instructions de rôle : [prompt.ts:73](../../server/modules/piecemaker-orchestrateur/prompt.ts:73).

**Remplacer ces préfixes par une autorisation globale `mcp__piecemaker` serait incorrect.**

## 6.2. Garder Légifrance en Python

Je déconseille sa réécriture en TypeScript pour cette fusion.

Le moteur contient déjà :

- Les recherches Légifrance et Judilibre.
- La déduplication et les filtres.
- Les lectures intégrales.
- Les historiques procéduraux.
- La connexion PISTE.
- Le dictionnaire.

La façade Node sait déjà choisir le Python installé et transmettre son environnement. Voir [legifrance/server.mjs:22](../../server/piecemaker/vendor/mcp/legifrance/server.mjs:22).

La cible raisonnable est :

1. Démarrer Python au premier besoin juridique.
2. Garder le processus pendant la session utile.
3. Traduire seulement le transport et les enveloppes.
4. Conserver les handlers et leurs validations.
5. Isoler une panne juridique du reste du MCP.

Le serveur Python gère déjà le passage de `connexion` aux outils connectés et émet `notifications/tools/list_changed`. Voir [mcp_stdio_server.py:86](../../server/piecemaker/vendor/mcp/legifrance/mcp_stdio_server.py:86) et [mcp_stdio_server.py:233](../../server/piecemaker/vendor/mcp/legifrance/mcp_stdio_server.py:233).

En mode compact, cette évolution peut modifier la disponibilité interne sans modifier les quatre méta-outils.

## 6.3. Garder deux outils juridiques directs

Je conserverais directement :

- `consulter_article`
- `consulter_decision`

Leurs schémas sont petits : environ **250 tokens ensemble** dans Luna.

Le vérificateur associe actuellement un nom d’outil, un identifiant officiel et le texte retourné. Il ignore aussi les messages portant `parentToolUseId`. [citation-turn.ts:315](../../server/piecemaker/harness/citation-turn.ts:315)

Les masquer derrière `pm_read` ou `pm_execute` imposerait de reconstruire cette observation.

**Leur coût est faible comparé au risque de perdre la preuve de lecture.** Même avec les modes natifs Codex ou OpenCode, il faudra vérifier que les événements conservent cette information.

Les recherches peuvent passer par la découverte compacte, mais leur guard doit recevoir l’identité canonique de l’opération. Le nom extérieur du méta-outil ne suffit pas.

## 6.4. Conserver la séparation des données Features et Artifacts

Les moteurs de stockage sont déjà partiellement partagés. La fusion MCP ne justifie pas une migration des collections.

Il faut préserver :

- Les propriétaires des données.
- Les versions conditionnelles.
- Les transactions de lots existantes.
- Les commentaires liés aux versions.
- Les capacités déclarées par chaque artifact.

Un point mérite une attention particulière : `openArtifacts` garde une carte `seen` en mémoire pour contrôler les publications. [artifacts.mjs:142](../../server/piecemaker/vendor/mcp/artifacts/artifacts.mjs:142)

**Partager cette instance entre plusieurs sessions modifierait la portée du contrôle.** La fusion doit conserver un état de lecture par session, ou le remplacer explicitement par un mécanisme équivalent.

# 7. Place du CLI `pm` et des Agent Skills

## 7.1. `pm` reste le chemin d’exécution des commandes existantes

Le CLI couvre déjà les opérations du dossier, le suivi, Catala, OKF, Word et les workflows. [pm.mjs:11](../../server/piecemaker/vendor/skills/Skill-PieceMaker/scripts/pm.mjs:11)

La façade doit continuer à passer par :

```text
opération du catalogue
    → commande autorisée
    → pmArgv
    → pm
    → service existant
```

`pmArgv` vérifie les noms de paramètres et construit un tableau d’arguments. Il faut conserver cette approche, sans produire une commande shell concaténée. [herisson.mjs:26](../../server/piecemaker/vendor/piecemaker-plugin/scripts/lib/herisson.mjs:26)

Le CLI et le MCP ont des rôles complémentaires :

- `pm` fournit un parcours naturel aux agents avec terminal.
- Le MCP fournit découverte, contrats et accès aux clients sans terminal.
- Les deux utilisent les mêmes opérations métier.

Il n’est pas nécessaire d’ajouter immédiatement toutes les fonctions Artifacts et coordination au CLI.

## 7.2. Les skills portent les méthodes, pas tous les schémas

Agent Skills formalise trois niveaux : métadonnées initiales, instructions à l’activation, puis références à la demande. Le champ `allowed-tools` reste expérimental et dépend du client. [Agent Skills — Specification](https://agentskills.io/specification)

PieceMaker applique déjà une partie de ce modèle :

- Features liste les références utiles.
- `Feature.read` charge une référence.
- Mistral dispose d’un outil `skill`.

Voir [catalogue.mjs:27](../../server/piecemaker/vendor/mcp/features/catalogue.mjs:27) et [tools.ts:124](../../server/piecemaker/mistral-sdk/tools.ts:124).

La répartition recommandée est :

| Contenu | Emplacement |
|---|---|
| « Quand utiliser cette fonction ? » | Résumé du catalogue |
| Paramètres obligatoires et contraintes | Contrat de l’opération |
| Méthode juridique ou documentaire | Skill |
| Exemple détaillé et cas rares | Référence du skill |
| Autorisation et validation | Code exécuté côté serveur |

Il faut conserver les règles essentielles dans les contrats. Une précondition de sécurité ne doit pas dépendre de la lecture facultative d’une référence.

# 8. Place exacte du code mode

## 8.1. Commencer par celui du client

Pour Claude, Codex ou OpenCode, la première option consiste à utiliser leurs mécanismes disponibles, sans installer un second moteur PieceMaker.

Cela réduit :

- Les dépendances.
- Les coûts de packaging.
- Les doubles sandboxes.
- Les différences entre appels directs et appels encapsulés.

Le serveur conserve les mêmes contrôles pour chaque appel reçu.

## 8.2. Ajouter un code mode serveur seulement pour les compositions utiles

Les cas intéressants sont :

- Parcourir plusieurs pages de résultats.
- Croiser des listes de fils et de livrables.
- Calculer des statistiques.
- Filtrer des données structurées.
- Enchaîner plusieurs lectures dépendantes.

Les cas peu intéressants sont :

- Lire un article.
- Poser une décision.
- Publier un artifact.
- Exécuter une seule commande `pm`.

FastMCP distingue lui aussi recherche, lecture du schéma et exécution. Sa documentation souligne le compromis entre tokens économisés et allers-retours supplémentaires. [FastMCP — Code Mode](https://gofastmcp.com/docs/servers/transforms/code-mode)

## 8.3. Première version : lecture seule

Le contrat facultatif pourrait être :

```json
{
  "name": "pm_execute",
  "description": "Composer des lectures PieceMaker autorisées dans une sandbox et retourner seulement le résultat utile.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "code": {
        "type": "string",
        "minLength": 1,
        "maxLength": 12000
      }
    },
    "required": ["code"],
    "additionalProperties": false
  },
  "annotations": {
    "readOnlyHint": true,
    "destructiveHint": false,
    "openWorldHint": true
  }
}
```

Ce schéma ne suffit pas à garantir la sécurité. L’exécuteur doit imposer :

- Une sandbox isolée.
- Aucun accès direct au système de fichiers, aux secrets ou au réseau.
- Un unique pont vers les opérations autorisées.
- Une limite de durée, de mémoire, d’appels et de sortie.
- Une limite distincte pour les appels externes.
- L’annulation des appels en cours.
- Une trace de chaque opération interne.

Ces limites doivent être fixées par le serveur. Le modèle ne doit pas pouvoir les augmenter.

**Une sandbox JavaScript serveur n’est pas une condition préalable à la fusion.** Sur ce dépôt, elle constitue un chantier supplémentaire.

## 8.4. Préserver la preuve juridique

Le code mode peut filtrer des résultats de recherche. Il ne doit pas faire croire qu’une source a été lue par le modèle lorsqu’elle n’a circulé qu’en interne.

Pour le parcours juridique :

1. Rechercher et trier les candidats.
2. Sélectionner les identifiants utiles.
3. Lire les textes retenus avec les outils directs.
4. Conserver les références officielles et le texte nécessaire à la citation.

L’économie doit porter d’abord sur les candidats rejetés et les données techniques.

# 9. Économies chiffrées

## 9.1. Base actuelle estimée

Somme des estimations Luna :

| Serveur | Outils | Tokens estimés |
|---|---:|---:|
| Légifrance connecté | 7 | 2 775 |
| Features | 3 | 1 425 |
| Artifacts | 4 | 2 550 |
| Orchestrateur | 35 | 6 000 |
| Fil | 3 | 400 |
| **Total** | **52** | **13 150** |

Sans connexion PISTE, la base estimée descend à **10 500 tokens**.

Ces chiffres excluent notamment les instructions globales, les skills, les outils locaux et les résultats métier. Ils ne décrivent pas le coût réel d’un client qui différerait déjà les outils.

## 9.2. Gain du filtrage par profil

À contrats inchangés :

| Profil | Catalogue retenu | Tokens estimés | Réduction face aux 13 150 |
|---|---:|---:|---:|
| Dossier | 14 outils | 6 750 | **48,7 %** |
| Fil | 17 outils | 7 150 | **45,6 %** |
| Coordinateur | 35 outils | 6 000 | **54,4 %** |

Ces profils ne sont pas une mesure du contexte actuel. Les permissions existantes peuvent déjà retirer une partie des outils selon le runtime.

**Ils donnent un plafond simple de réduction du catalogue**, avant toute découverte progressive.

## 9.3. Budget cible du mode compact

Pour le profil dossier :

| Situation | Budget proposé | Réduction face au catalogue complet |
|---|---:|---:|
| Quatre méta-outils, deux lecteurs juridiques, orientation courte | **1 200–1 800 tokens** | **86,3–90,9 %** |
| Même surface avec quelques contrats chargés | **2 500–4 000 tokens** | **69,6–81,0 %** |

Ce sont des **budgets de conception à mesurer**, pas des résultats obtenus.

Les profils fil et coordinateur peuvent garder directement un ou deux outils fréquents :

- Fil : `reply`, éventuellement `ask_decision`.
- Coordinateur : `post_message`, `no_reply_needed`.

Cela évite de payer une découverte pour terminer chaque tour.

## 9.4. Exemple de conversation sur vingt requêtes

Hypothèse illustrative :

- Catalogue actuel : 13 150 tokens par requête.
- Surface compacte : 1 500 tokens.
- Contrats découverts : 1 500 tokens conservés pendant les dix-huit dernières requêtes.

Calcul :

```text
Avant : 20 × 13 150
      = 263 000 tokens de catalogue cumulés

Après : 20 × 1 500 + 18 × 1 500
      = 57 000 tokens

Différence : 206 000 tokens
           ≈ 78,3 %
```

Ce calcul additionne la présence du catalogue dans les entrées successives. Il ne prédit pas la facture.

Le coût financier dépend du cache, du modèle et des tours supplémentaires. La formule pertinente reste :

```text
coût =
  tokens d’entrée non cachés × tarif d’entrée
  + tokens d’entrée cachés × tarif de cache
  + tokens de sortie × tarif de sortie
```

## 9.5. Gain potentiel sur les résultats

Supposons qu’un traitement consulte quarante objets :

- Résultat complet : 1 200 tokens par objet.
- Champs utiles : 100 tokens par objet.

```text
Résultats complets : 48 000 tokens
Résultat filtré   :  4 000 tokens
Économie          : 44 000 tokens, soit 91,7 %
```

Cet exemple illustre le principal intérêt du code mode. **Une projection de champs ou une requête SQL adaptée peut parfois obtenir le même gain plus simplement.**

Il faut donc optimiser dans cet ordre :

1. Réduire les résultats à la source.
2. Paginer les données.
3. Retourner des identifiants et résumés.
4. Charger les détails nécessaires.
5. Ajouter du code mode pour les compositions restantes.

# 10. Migration par étapes réversibles

| Étape | Travail proposé | Critère de passage | Retour arrière |
|---|---|---|---|
| **0. Mesurer** | Capturer les catalogues et requêtes sur des dossiers fictifs | Baseline par client, profil et tâche | Aucun changement produit |
| **1. Unifier la façade** | Ajouter le nouveau MCP avec les contrats actuels | Parité des résultats, erreurs et ressources | Réactiver les cinq déclarations |
| **2. Établir les profils** | Relier rôle, session et dossier côté runtime | Aucun accès hors rôle ou dossier | Revenir aux connexions et permissions précédentes |
| **3. Ajouter le mode compact** | Introduire recherche, contrats, lecture et action | Réduction mesurée sans régression de réussite | Repasser en exposition native |
| **4. Réparer la traçabilité** | Transmettre les opérations canoniques aux guards et au suivi | Recherche protégée et citations toujours vérifiables | Garder les opérations concernées directes |
| **5. Normaliser les résultats** | Ajouter les sorties structurées et limiter les données inutiles | Résultats exploitables par les clients ciblés | Conserver les enveloppes historiques |
| **6. Réduire les processus Node** | Mutualiser les adaptateurs, sans partager les états de session | Parité, isolation et arrêt propre | Revenir aux sous-processus relayés |
| **7. Évaluer le code mode** | Composer d’abord des lectures | Gain supplémentaire sur des tâches réelles fictives | Désactiver uniquement `pm_execute` |
| **8. Migrer le protocole** | Ajouter le support 2026 avec compatibilité nécessaire | Matrice client validée | Conserver l’adaptateur classique |

## 10.1. Ne pas activer les deux catalogues simultanément

Pendant les essais, un dossier utilise soit :

- Les cinq serveurs historiques.
- Le serveur unifié.

Les exposer ensemble doublerait les choix et fausserait les mesures.

Le remplacement doit cibler uniquement les déclarations gérées par PieceMaker. Les connecteurs ajoutés par l’utilisateur doivent être conservés.

Le mécanisme actuel d’installation prend déjà des instantanés des configurations. Il constitue un point de départ pour une bascule réversible. [connector-installation.ts:237](../../server/piecemaker/library/connector-installation.ts:237)

## 10.2. Fichiers et consommateurs à couvrir

La migration dépasse les cinq fichiers `server.mjs` :

- Déclaration et retrait des MCP.
- Installation des configurations par client.
- Permissions fil et coordinateur.
- Prompts mentionnant les anciens noms.
- Guards fondés sur les noms d’outils.
- Vérificateur de citations.
- Adaptateur Mistral et traitement des sorties.
- Catalogue Hérisson et carte des instructions.
- Tests de contrat et documentation des commandes.

La carte d’instructions référence déjà les guards et le Hérisson. Les changements de consignes doivent y être reportés. Voir [instructions.json:82](../../scripts/carte-outils/instructions.json:82).

# 11. Vérification à prévoir

Les essais doivent comparer des tâches complètes, pas seulement la taille de `tools/list`.

| Parcours | Propriété à vérifier |
|---|---|
| Dossier sans PISTE | Les autres fonctions restent disponibles ; la connexion juridique reste découvrable |
| Recherche juridique | Même requête métier, mêmes filtres et même contrôle d’accès |
| Consultation puis citation | Source reconnue, texte disponible et citation vérifiable |
| Fil | Réponse possible, administration des autres fils refusée |
| Coordinateur | Coordination possible, contournement par `pm_act` refusé |
| Artifact modifié simultanément | Conflit de version conservé entre deux sessions |
| Mode plan Mistral | Lectures disponibles, actions refusées |
| Compaction | Redécouverte possible sans instructions perdues |
| Changement de catalogue | Rafraîchissement ou repli correct selon le client |
| Code mode annulé | Appels interrompus et absence de poursuite invisible |

Les métriques prioritaires sont :

- Tokens d’entrée non cachés et cachés.
- Tokens des résultats.
- Nombre de recherches et de lectures de contrats.
- Nombre de tours du modèle.
- Latence médiane et haute.
- Taux de réussite.
- Erreurs de paramètres.
- Mauvais choix d’opération.
- Refus de permissions attendus.
- Qualité de la traçabilité juridique.

Les benchmarks doivent employer uniquement des données fictives, hors des dossiers réels.

# 12. Risques principaux et décisions recommandées

| Risque | Origine concrète | Réponse |
|---|---|---|
| **Perte de permissions par opération** | Un proxy générique masque l’outil appelé | Autoriser chaque opération côté serveur ; conserver des outils directs lorsque nécessaire |
| **Contournement des guards** | Regex fondées sur les anciens noms | Transmettre l’identité canonique avant exécution |
| **Perte de preuve de lecture** | Le vérificateur observe les outils de consultation | Garder les deux lecteurs directs ; vérifier les événements des code modes natifs |
| **Mélange de sessions** | Instances et cartes `seen` partagées | Isoler l’état par session autorisée |
| **Catalogue périmé** | Clients sans rafraîchissement fiable | Surface compacte stable et vérification à chaque appel |
| **Double découverte** | Recherche native puis recherche PieceMaker | Choisir le mode d’exposition au démarrage |
| **Coût déplacé vers les tours** | Trop d’étapes de navigation | Accès direct aux opérations connues et outils fréquents épinglés |
| **Gonflement des sorties** | JSON texte plus résultat structuré dupliqués | Mesurer le comportement réel de chaque adaptateur |
| **Panne générale** | Façade unique mal isolée | Chargement différé et erreurs confinées au domaine |
| **Incompatibilité client** | Évolution des formats et du protocole | Adaptateurs versionnés, notamment pour OpenCode |
| **Sandbox disproportionnée** | Nouveau moteur pour quelques compositions | Reporter le code mode serveur jusqu’à preuve de gain |
| **Réécriture Python coûteuse** | Confusion entre fusion et changement de langage | Conserver le moteur juridique existant |

**Le premier lot utile est donc limité : façade unique, profils, catalogue commun et mode compact pour Mistral.** Il doit conserver les lecteurs juridiques directs et les moteurs actuels.

Le code mode serveur vient ensuite, seulement si les résultats intermédiaires restent un coût important. La migration vers MCP 2026 constitue un chantier distinct.

**Non exécuté :** aucun serveur, test, benchmark runtime ou appel métier ; aucun fichier créé ou modifié, aucun commit.  
**Limite principale :** les économies locales restent estimées ; la compatibilité effective dépend des versions et des événements réellement transmis par chaque client.