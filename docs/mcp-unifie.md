# Le serveur MCP unifié piecebridge

`piecebridge` remplace les serveurs MCP historiques de PieceMaker (`legifrance`, `features`, `artifacts`, `fil`, `orchestrateur`) par une façade unique, branchée sur les moteurs métier existants. Les moteurs ne changent pas : la façade route chaque opération vers le moteur d'origine. Le chantier de fusion est documenté dans `docs/recherche-fusion-mcp/` (plan et rapports de lots) ; cette page décrit l'état final.

## Architecture

### Le registre canonique

`server/modules/piecemaker-mcp/catalogue.ts` tient le registre de toutes les opérations. Chaque opération porte un identifiant stable (`features.Feature.list`, `artifacts.Artifact.publish`, `thread.reply`, `project.start_thread`, `legal.consulter_article`), son origine canonique (serveur historique, outil, action, paramètres fixés), son contrat exact et sa classification : `read` ou `act`.

Le registre expose une opération par action, là où les serveurs historiques exposaient un outil composite par famille (`Feature` avec son énumération d'actions). Conséquence mesurée : le mode natif de piecebridge transmet plus de définitions que l'exposition historique. L'économie de contexte vient du mode compact, pas du mode natif.

### Les profils

Trois profils d'exécution, réglés au lancement seulement ; aucun argument d'outil ne peut changer le profil.

| Profil | Contenu |
|---|---|
| `dossier` | opérations Features, opérations Artifacts, outils juridiques |
| `fil` | profil dossier plus les dix opérations du fil |
| `coordinateur` | opérations de coordination du projet, plus les deux lecteurs juridiques ; aucune opération de production de dossier |

Un fil ne reçoit jamais les opérations `project.*` : il ne peut pas administrer les autres fils. Un coordinateur ne reçoit jamais les opérations `features.*` ni `artifacts.*` : il délègue, il ne produit pas. Les deux lecteurs juridiques directs (`consulter_article`, `consulter_decision`) restent visibles dans les trois profils.

Les profils `fil` et `coordinateur` sont vérifiés contre le service orchestrateur existant (`resolveUnifiedSession` dans `session.ts`) : clé de session vivante, dossier autorisé, nature de clé. Un sous-agent ne reçoit jamais les droits privilégiés de son parent.

### La façade : modes natif et compact

`createUnifiedServer` (`server.ts`) expose deux modes, réglés au lancement (`--profile`, `--mode`, ou `PIECEBRIDGE_PROFILE` / `PIECEBRIDGE_MODE` ; défauts `dossier` / `native`).

- Mode natif : chaque opération du profil devient un outil MCP, sous son identifiant du registre.
- Dans les deux modes, les profils dossier et fil disposent de `volets_ouverts`. Cet outil sans paramètre lit les volets du dossier de la session comme `pm tab lister`.
- Mode compact : quatre méta-outils et les deux lecteurs juridiques directs. `pm_search` recherche les opérations du profil (cinq par page, huit au maximum, curseur versionné), `pm_describe` restitue le contrat exact d'une à trois opérations, `pm_read` appelle en lecture seule, `pm_act` appelle en action. Le schéma d'entrée compact est fixé : `{ operation, args }`.

`pm_read` refuse toute opération classifiée `act` ; `pm_act` refuse toute opération interdite au profil. Les paramètres de session (`dossier`, `root`, et `session_key` hors contrat du fil) ne passent jamais par les arguments du modèle.

### L'identité canonique

`identity.ts` résout l'identité de chaque appel (serveur, outil, action, arguments validés, contexte de sous-agent, chat et tour fournis par le runtime) à partir du registre, jamais d'un champ libre fourni par le modèle. Les hooks (garde de recherche juridique, Hérisson, matchers Claude/Codex/Vibe) et le harnais de citations reconnaissent les noms historiques, les noms natifs et les appels compacts.

### Le pont Légifrance à démarrage différé

`legal-adapter.ts` démarre le moteur Python Légifrance au premier appel juridique, pas au lancement du serveur. Un seul démarrage est partagé entre appels concurrents. Le délai et l'annulation sont armés avant le démarrage : un moteur bloqué ne suspend jamais l'appel indéfiniment, un appel annulé n'est jamais rejoué, et la fermeture de session ferme le processus sans orphelin.

## Sessions vérifiées et injections runtime

Le runtime assemble la façade (`unified-mcp-runtime.ts`) et vérifie les profils privilégiés auprès du service orchestrateur existant, en processus ; la façade ne détient jamais la clé de session. Les opérations du fil et du coordinateur passent ensuite par le relais HTTP loopback existant du service.

- Claude, Codex, Cursor et OpenCode reçoivent le mode natif par déclaration de dossier.
- Le SDK Mistral, Vibe et Grok reçoivent le mode compact. Le SDK Mistral n'écrit aucune déclaration : la façade compacte est montée en mémoire (`InMemoryTransport`) au début du tour, la clé n'apparaît dans aucune requête envoyée au modèle.
- Les tours de fil et de coordinateur portent `TurnOptions.unifiedSession` (dossier, profil, clé) ; un tour sans session unifiée garde l'exposition historique, sans réécriture de fichier en cours de tour.

## Migration des déclarations

`declarePieceMakerServer` (`server/piecemaker/mcp-declaration.ts`) déclare piecebridge dans six formats : `.mcp.json` (Claude), `.codex/config.toml` (Codex), `.cursor/mcp.json` (Cursor), `opencode.json` (OpenCode), `.vibe/config.toml` (Vibe) et `.grok/config.toml` (Grok). Mode natif pour Claude, Codex, Cursor et OpenCode ; mode compact pour Vibe et Grok ; profil `fil` pour les déclarations de dossier (dossier ∪ fil reproduit l'exposition historique des quatre serveurs).

- Jamais de double exposition : piecebridge et les serveurs historiques gérés ne sont jamais actifs ensemble ; `piecemaker` et `orchestrateur` restent retirés.
- Idempotence : un deuxième passage ne réécrit aucun fichier (comparaison de contenu avant écriture).
- Une configuration invalide bloque la migration de son fichier sans l'écraser, et n'empêche pas les autres fichiers.
- Les serveurs tiers déclarés par l'avocat sont conservés.

## Retour arrière

`removeUnifiedMcpServer` retire piecebridge des six formats sans rien restaurer. `rollbackUnifiedMcpServer` restaure ensuite les déclarations gérées (`legifrance`, `features`, `artifacts`, `fil`) ; `piecemaker` et `orchestrateur` ne reviennent jamais. L'ordre est sans état : retirer puis restaurer.

## Disponibilité juridique

Sans identifiants PISTE, le moteur réel n'expose que l'outil `connexion`. Les deux lecteurs directs restent visibles dans la façade ; leur appel renvoie alors une erreur explicite avec le parcours de connexion (`legal.connexion`), sans aucune preuve de lecture pour le harnais de citations. Après la connexion guidée, les lecteurs fonctionnent sans redémarrage.

Quand le moteur Python est indisponible, l'appel juridique renvoie une erreur propre (`isError`) et toutes les opérations non juridiques restent utilisables dans la même session. La ressource `dictionnaire-juridique` reste accessible par l'adaptateur ; elle n'est pas exposée comme ressource MCP par piecebridge (voir limites).

## Mesures de contexte

`node scripts/piecemaker/measure-mcp-context.mjs --offline` mesure le budget hors réseau : aucun appel IA, aucune clé. Il démarre piecebridge par son lanceur, interroge `tools/list`, reformate les définitions comme le SDK Mistral les envoie, et déroule un scénario compact sur un dossier fictif. Les serveurs historiques sont mesurés de la même façon pour calibrer l'approximation ; Légifrance n'est pas démarré, ses définitions viennent de `contracts.json` (égalité vérifiée avec l'export Python par les tests du module).

Méthode de comptage : les caractères sont comptés exactement ; les tokens sont estimés à un token pour quatre caractères. C'est une approximation explicite, jamais une mesure de tokens. Les références de comparaison restent **8 770 tokens** (session de dossier historique) et **14 140 tokens** (coordinateur), mesures réelles fournies par le plan de fusion. L'approximation est calibrée sur ces références : le même comptage appliqué à la surface historique donne 9 655 tokens estimés pour le dossier (rapport réel/estimé 0,91) et 17 472 pour le coordinateur (0,81).

Chiffres observés (sources, lanceur en mode dévolution tsx, Node 24, dossier fictif) :

| Surface | Outils | Caractères transmis | Tokens estimés | Après calibration |
|---|---:|---:|---:|---:|
| piecebridge compact (les trois profils, surface identique) | 6 | 3 885 | 972 | 883 |
| piecebridge natif / dossier | 88 | 170 224 | 42 556 | 38 655 |
| piecebridge natif / fil | 98 | 177 255 | 44 314 | 40 252 |
| piecebridge natif / coordinateur | 40 | 31 253 | 7 814 | 7 098 |
| historique dossier (référence réelle 8 770) | 25 | 38 617 | 9 655 | 8 770 |
| historique coordinateur (référence réelle 14 140) | 63 | 69 886 | 17 472 | 14 140 |

- Budget visé pour le mode compact : **1 200 à 1 800 tokens**. La surface compacte estimée est de 883 tokens après calibration : pas de dépassement à expliquer, la surface est sous le plancher du budget.
- Scénario compact observé (profil `fil`) : quatre tours — recherche (5 393 caractères), page suivante (3 268), contrat de deux opérations (2 023), lecture réelle (1 748) ; soit 12 432 caractères de résultats, environ 3 109 tokens estimés. Les définitions accompagnent chaque requête : le coût par tour est la surface plus le résultat du tour. Une recherche large coûte plus qu'une lecture directe.
- Le mode natif coûte plus que l'exposition historique (une opération par action au lieu d'un outil composite par famille). Aucun gain de chargement différé n'est affirmé : les surfaces natives sont mesurées telles qu'un client les reçoit à `tools/list`, sans observation d'un client qui ne chargerait qu'à la demande.

## Limites observées et points ouverts

- La ressource `dictionnaire-juridique` n'est pas exposée comme ressource MCP par piecebridge ; elle reste accessible via l'adaptateur.
- Les annotations `openWorldHint` des contrats Python ne sont pas fusionnées dans la façade ; seul `readOnlyHint` distingue lecture et action.
- L'injection Claude de piecebridge (options de requête) cohabite avec la déclaration de dossier du même nom : les options priment. Risque résiduel si un client chargeait les deux : il verrait le profil injecté.
- **Résolu — matchers Vibe.** La garde Légifrance et le Hérisson reconnaissent les anciens noms, les noms natifs et les appels compacts de piecebridge. Vibe utilise `mcp_piecebridge.legal_Search_Code`, `mcp_piecebridge.pm_read` et `mcp_piecebridge.pm_act`. Le moteur historique utilise `piecebridge_legal.Search_Code`, `piecebridge_pm_read` et `piecebridge_pm_act`.
- Les formes d'écriture par format sont dupliquées dans `unified-mcp-declaration.ts` (constructeurs de `connector-installation.ts` privés) ; elles sont identiques au mécanisme existant et testées par le retour arrière.
- Le lanceur privilégie le module compilé (`dist-server`) sur les sources : une copie de dev ayant déjà compilé utilisera le compilé, comme l'application packagée.
- `pm_execute` (lot 13 du plan, composition de lectures en code mode serveur) n'est pas implémenté : la fusion est complète sans lui.
- Hypothèses retenues : profil `fil` pour les déclarations de dossier ; « session historique » = tour sans `unifiedSession` ; le SDK Mistral reçoit la façade compacte en mémoire dès qu'une session unifiée existe ou que piecebridge est déclaré.

## Tests et fichiers

```sh
./node_modules/.bin/vitest run --config scripts/piecemaker/mcp-vitest.config.mjs server/modules/piecemaker-mcp/tests --pool threads --configLoader native --no-cache
node scripts/piecemaker/measure-mcp-context.mjs --offline
```

| Rôle | Fichier |
|---|---|
| Module TypeScript | `server/modules/piecemaker-mcp/` (`catalogue.ts`, `profiles.ts`, `identity.ts`, `dispatch.ts`, `legal-adapter.ts`, `discovery.ts`, `session.ts`, `server.ts`, `index.ts`) |
| Lanceur stdio | `server/piecemaker/vendor/mcp/unified/server.mjs` |
| Déclarations et retour arrière | `server/piecemaker/mcp-declaration.ts`, `server/piecemaker/unified-mcp-declaration.ts` |
| Assemblage runtime | `server/piecemaker/unified-mcp-runtime.ts` |
| Mesure de contexte | `scripts/piecemaker/measure-mcp-context.mjs` |
| Parcours de bout en bout | `server/modules/piecemaker-mcp/tests/parcours.vitest.ts` |
| Surface au modèle | `server/modules/piecemaker-mcp/tests/context-budget.vitest.ts` |
