# MCP PieceMaker

Serveurs stdio embarqués. `mcp-declaration.ts` déclare le serveur unifié
`piecebridge` dans chaque dossier et **retire** `piecemaker` (remplacé par le
skill `Skill-PieceMaker` / `scripts/pm`). L’étape `12-mcp-piecemaker` retire
l’enregistrement Claude en portée utilisateur.

- `unified` (`unified/server.mjs`) — serveur unifié `piecebridge` :
  façade unique (natif ou compact) sur les moteurs `features`, `artifacts`,
  `fil`, `orchestrateur` et Légifrance, par profil (`dossier`, `fil`,
  `coordinateur`). Module : `server/modules/piecemaker-mcp/`. Détail :
  `docs/mcp-unifie.md`.
- `piecemaker` (`piecemaker/server.mjs`) — conservé pour un client MCP
  sans shell ; plus déclaré par défaut. `conversion`, `sql`, `afficher`,
  `tabular_review`,
  `tabular_review_index`.
- `legifrance` (`legifrance/server.mjs`) — runtime Python vendu
  (`mcp_stdio_server.py`), venv isolé dans `~/.piecemaker/mcp-legifrance/`.
  Identifiants PISTE : `~/.config/mcp-legifrance/.env`. Exposé par
  `piecebridge`, qui démarre ce moteur au premier appel juridique.

`REPO_ROOT` du serveur `piecemaker`, calculé deux niveaux au-dessus de
`piecemaker/server.mjs`, résout vers `server/piecemaker/vendor/`.

Aucune donnée utilisateur, aucun dossier, aucun document juridique réel.
