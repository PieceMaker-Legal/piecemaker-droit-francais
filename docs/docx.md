# Documents Word (`.docx`)

Le skill `docx-cli` guide l’assistant. Le volet Commentaires guide l’avocat.
Les deux utilisent les services de `server/modules/piecemaker-docx/`.
Les routes HTTP du module se terminent par `.routes.ts`. Le serveur raccorde le terminal, les projets et les artefacts dans `server/piecemaker/`.

| Fonction | Point d’entrée dans le module |
| --- | --- |
| Identifier le document et retrouver ses données | `docx-document-location.service.ts` et `docx-document-identity.store.ts` |
| Préparer et enregistrer une modification | `docx-document.service.ts` et `docx-document-state.service.ts` |
| Adapter les commandes du terminal | `docx-cli.ts` |
| Gérer les versions, les révisions et les choix | `docx-review.service.ts` |
| Lier une note et retrouver ses extraits | `docx-note-citations.service.ts` |
| Vérifier les sources pour le volet, le workflow, le terminal et le MCP | `docx-sources-check.service.ts` |

## 1. Côté assistant — skill `docx-cli`

| Quoi | Où |
| --- | --- |
| Installation (skill vendu, déclaré dans chaque dossier) | `server/piecemaker/vendor/skills/docx-cli/`, `server/piecemaker/skill-declaration.ts` |
| Règles de rédaction par document et templates (déclaré dans chaque dossier) | `server/piecemaker/vendor/piecemaker-plugin/skills/style-redaction-cabinet/SKILL.md` |
| Style Word du cabinet (profil hors dépôt, `~/.piecemaker/custom/style-docx/` ; document créé et LibreOffice) | `server/piecemaker/vendor/piecemaker-plugin/skills/style-redaction-cabinet/scripts/style-docx.py`, `references/configuration-style-docx.md` |
| Garde-fou Bash (`docx read pièce.docx` passe par le hook) | `server/piecemaker/vendor/piecemaker-plugin/scripts/protect-originals.mjs` |
| Classement des `.docx` produits par l'IA | `server/piecemaker/vendor/piecemaker-plugin/scripts/classify-ai-documents.mjs` |

- Remplace `document-skills:docx` : le binaire `docx` mute l'OOXML **en place**
  (styles maison, thème et objets embarqués conservés), adresse le contenu par
  localisateurs stables, et expose `docx track-changes` pour les actes à relire.
- Le skill est copié dans `.agents/skills/docx-cli/` de chaque dossier (liens
  Claude, Cursor, OpenCode, Grok). Le binaire `docx` est posé au premier usage
  (`scripts/bootstrap.sh`, version épinglée, SHA-256 vérifié).
- Travaillant entièrement par Bash, il est couvert par `protect-originals.mjs`,
  qui inspecte aussi les commandes shell. Par défaut seuls PDF et images sont
  protégés (`lib/protection.cjs`, `PROTECTED_EXTENSIONS`) : un `.docx` n'est
  pas couvert par ce filtre de lecture. La protection des écritures Word est distincte.
- Variantes de nom : le proxy rétablit un code (`SAS_N`) sous sa variante
  principale, alors que le nom du fichier peut contenir une autre variante. Si
  un mot de la commande désigne un fichier absent, le hook le masque avec le
  dictionnaire (`auth.db`) et cherche dans le dossier le seul fichier dont le
  nom masqué est identique. Il renvoie alors la commande corrigée
  (`updatedInput`) : `allow` pour une lecture `docx` et pour Codex, `ask` sinon
  pour Claude. Mistral applique la même correction par `guard`
  (`server/piecemaker/mistral-sdk/tools.ts`). Plusieurs fichiers possibles :
  le hook refuse la commande et liste leur taille exacte et leurs dates, sans
  nom. L'IA relance la commande précédée de `PIECEMAKER_TAILLE=<octets>` ; le
  hook retient le fichier de cette taille, le plus récemment créé en cas
  d'égalité. Les contrôles de protection portent sur la commande corrigée.

## 2. Côté avocat — visionneuse / éditeur intégré

Ouvrir un `.docx` depuis l'arborescence affiche un éditeur Word complet
(`@eigenpal/docx-editor-react`, Apache-2.0, interface `fr`) au lieu du message
« Fichier binaire ».

| Fichier | Rôle |
| --- | --- |
| `src/piecemaker/docx/DocxDocumentViewer.tsx` | Éditeur, rechargement externe, enregistrement automatique |
| `src/piecemaker/docx/index.ts` | `DocxDocumentViewer`, `isDocxDocument` |
| `src/modules/code-editor/CodeEditor.tsx` | **Seul fichier CloudCLI touché** : import + une ligne de branchement, juste avant le rendu binaire |
| `server/modules/piecemaker-docx/docx-document.routes.ts` | Version et sauvegarde avec `If-Match` |
| `server/modules/piecemaker-docx/` | Normalisation OOXML, lecture du mtime et écriture atomique |
| `server/piecemaker/index.ts` | Montage du routeur |

Fonctionnement :

- Lecture des octets par l'API CloudCLI existante (`api.readFileBlob`).
- Toutes les secondes, comparaison du `mtime` : si le fichier a changé sur
  disque (par exemple `docx-cli` côté assistant), le document est mis à jour
  sur place, sans rechargement : `loadDocument` remplace le modèle, puis une
  transaction ProseMirror n'applique que la différence. Le défilement et le
  panneau des commentaires sont conservés.
- Le bouton d'ajout de commentaire de la bibliothèque est repositionné
  au-dessus du début de la sélection. Un clic ouvre directement le panneau
  des commentaires.
- Le texte des commentaires et la réponse en cours de l'assistant sont rendus
  en Markdown (`CommentMarkdown.tsx`, `react-markdown` avec GFM). Le texte
  brut de la bibliothèque reste dans le DOM, masqué.
- Après une frappe ou un clic de l'utilisateur, chaque `onChange` programme un
  enregistrement 800 ms plus tard. `save()` est sélectif par défaut : seules
  les parties modifiées de l'archive sont repackagées. Les sauvegardes sont
  sérialisées pour préserver l’ordre des écritures.
- Écriture atomique (fichier `.tmp` puis `rename`), 100 Mo maximum.
- La sauvegarde corrige l’attribut `w:csTheme` émis par l’éditeur en
  `w:cstheme`, conformément au schéma OOXML. Les autres parties du document
  sont conservées ; un fichier valide reste identique octet pour octet. Une
  archive illisible est refusée avant toute écriture sur le document existant.
- Route derrière `authenticateToken` (montage `/api/piecemaker`), limitée aux
  `.docx`. Le serveur vérifie le chemin réel et refuse les liens qui sortent du projet.
  Les fichiers externes ouverts explicitement suivent le contrôle distinct de `externalRegularFile`.

### Volet du document

Un seul volet, à droite du document, regroupe tout. C'est le volet latéral
natif d'Eigenpal (`agentPanel` : en-tête, fermeture, largeur réglable). Il est
ouvert par défaut sur Commentaires : les fils sont empilés, et un clic amène à
la ligne commentée (`scrollToCommentId`). Dans une visionneuse de moins de
800 px, il s'ouvre fermé pour laisser la page lisible. Le bouton « Volet » de la
barre d'outils l'ouvre et le ferme. Le bouton « Table des matières » ouvre
l'onglet Plan. Le zoom suit la largeur disponible, borné entre 60 % et 100 %.
`DocxSidePanel.tsx` affiche six onglets, qui passent à la ligne si le volet est
étroit :

| Onglet | Contenu |
| --- | --- |
| Plan | Plan natif d'Eigenpal (`showOutline`), placé par CSS sur l'onglet (`docxDocumentViewer.css`) |
| Chat | Conversation annexe du document (`DocxChatTab.tsx`) |
| Commentaires | Fils, réponses, choix réversibles, historique et modifications suivies (`DocxCommentsTab.tsx`) |
| Fiche | Fiche partie existante, ouverte par un clic sur un nom surligné |
| Sources | Liste des notes dans leur ordre d’apparition, état du contrôle et détail au clic |
| Workflows | Contrôles du document, dont « Vérifier les sources » |

- Chat : le bouton « Démarrer la conversation » bifurque la session ouverte du
  dossier, comme une conversation annexe (`forkSideConversation`), puis affiche
  `SessionTab`. La session est mémorisée par document (`localStorage`).
  « Nouvelle » l'oublie.
- Quand l'onglet Chat est affiché, une sélection de texte dans le document
  (souris ou clavier) émet `piecemaker:chat-pick` (nature « Passage », texte
  complet en note). La pastille s'ajoute au champ du chat du volet, grâce à
  `data-chat-picks-target`.
- Commentaires : tous passent par le volet, jamais par la marge. Les
  commentaires sont contrôlés (`comments` / `onCommentsChange`) ; `save()`
  sérialise cette liste. La bulle native d'ajout est interceptée au
  `mousedown` : elle pose la marque en attente sur la sélection et ouvre un
  brouillon « Nouveau commentaire » en tête de l'onglet. « Commenter » donne
  l'identifiant à la marque (`createComment` du core, allocateur propre
  réamorcé à chaque création), ajoute le fil et enregistre. Répondre et
  résoudre modifient la liste puis enregistrent. ⌘/Ctrl-clic sur un passage
  commenté cible son fil. La bulle sur un passage déjà commenté ouvre son fil
  au lieu d'écraser la marque (une seule marque `comment` par passage). Quitter
  l’onglet Commentaires annule le brouillon. Les fils résolus apparaissent tout en bas
  dans un accordéon fermé par défaut. On peut les rouvrir.
  Une proposition suivie et annotée apparaît une seule fois, avec son motif.
  Le sélecteur Versions ouvre les anciens documents en lecture seule.
  Le Plan affiche les titres en entier. La marge ne s'ouvre plus que pour les révisions ;
  ses cartes et marqueurs de commentaire sont masqués par CSS.

### Choix dans un commentaire

`commentChoices.ts` reconnaît une liste finale sous le titre « Propositions » dans le commentaire ou ses réponses.
Chaque clic remplace le passage marqué, sans appel au modèle. On peut changer de choix ou rétablir le texte d’origine.
Le remplacement exige une ancre continue de mise en forme uniforme, sans note ni révision en cours.
Si le passage diffère du choix actif, l’éditeur refuse de l’écraser.

Le client transmet le DOCX et le choix dans la même requête avec `If-Match`.
`docx-review.service.ts` conserve le texte d’origine, les options et les décisions datées dans `.piecemaker/word/<clé>/review.json`.
Le fichier Word conserve le commentaire et ses réponses. Le journal des décisions reste dans le dossier.

### Consultation depuis une note native

- `documentTarget.ts` lit la cible dans le contexte paginé public d’Eigenpal.
  Un clic sur un nom connu de la base du dossier ouvre sa fiche d’identité,
  sans surlignage Word. Le lecteur charge les valeurs réelles et masquées des
  mappings (`identityTerms`, `/api/piecemaker/knowledge/graph`) à
  l’ouverture du document ; la plus longue occurrence sous le clic gagne, en
  mots entiers et sans casse. Les commentaires, liens et révisions restent
  natifs. Les notes natives ouvrent le volet Sources sans démonter l’éditeur.
- `identityHighlights.ts` souligne en orange les mêmes termes dans les pages
  (API CSS Custom Highlight, sans toucher au DOM d’Eigenpal), paragraphe par
  paragraphe : un nom réparti sur plusieurs runs est trouvé ; un nom coupé
  entre deux pages ne l’est pas.
- La fiche d’identité et les sources s’affichent dans les onglets Fiche et
  Sources du volet du document. Un changement de fichier écarte la cible
  précédente.
- `DocxSourcesPanel.tsx` demande la liste avec `?overview=1`. Le serveur réutilise le contrôle de `pm docx sources`.
  Le volet affiche une ligne par extrait, avec le titre de la source. Une référence sans liaison reste rouge.
  Si une seule citation est liée, le contrôle relit le passage entre guillemets juste avant l’appel dans le même paragraphe.
  Dans les autres cas, il vérifie les extraits enregistrés. Pour le droit, il utilise la copie conservée.
  Le vert confirme la présence du passage sans garantir sa portée juridique. Le rouge inclut les résultats jaunes du workflow.
  Pour une note précise, le volet lit la liste des sources avec
  `/api/piecemaker/docx-note-citations`. Il appelle le résolveur seulement
  après le choix d’une source, ou automatiquement s’il n’y en a qu’une.
- Le serveur vérifie la version de la note et compose le lecteur texte, PDF,
  DOCX, juridique ou XLSX. Les lecteurs restent en consultation.
- Les copies juridiques complètes sont stockées avec leur source et bornées à
  20 Mo par copie et 32 Mo par registre. Une copie modifiée reste périmée.
- L’agent relie une note à une pièce avec `pm docx note <document> <N>
  --piece <chemin> --extrait "…"` (Feature `link_note_source`). N est le
  numéro affiché ; le serveur le traduit en `w:id`, vérifie l’extrait mot pour
  mot avec le résolveur de pièce, puis écrit le registre
  (POST local `/api/piecemaker/local/docx-note-citations`, boucle locale
  seulement). Pour une source juridique, `--juridique ID` remplace `--piece <chemin>`.
  Le serveur récupère le texte et vérifie l’extrait avant de créer le lien.
  Pour les classeurs, `--feuille` et `--cellule` désignent une cellule. Pour le droit, `--date` demande un contrôle de vigueur.
  Le MCP unifié expose `features.case.link_note_source`, `features.case.link_note_sources` et `features.case.check_docx_sources`.
  La commande `pm docx notes` valide jusqu’à 100 liaisons avant de remplacer le registre.
  La commande `pm docx sources --compact` compte les citations et renvoie les anomalies avec type et rang.
  Le [guide de commandes](../server/piecemaker/vendor/skills/docx-cli/references/commands.md#link-notes) donne les arguments et les exemples.
- Une note sans source garde le comportement natif d’Eigenpal. Le sélecteur
  permet de choisir entre plusieurs sources. Fermer le volet rend le focus à
  l’acte.

### Question à l'assistant depuis un commentaire

La case « Envoyer mes commentaires à Claude / Codex / Mistral » de l'onglet
Commentaires apparaît quand le chat affiche le même dossier. La réponse en
cours s'affiche dans le fil, puis s'y ajoute comme réponse. Le choix est mémorisé.
Le fournisseur est celui de la session ouverte ; sans session, celui choisi
pour la nouvelle conversation. La question démarre alors cette conversation,
et la session créée est rattachée à la question au sondage suivant.
Le sélecteur de modèle du chat, placé à côté de la case, choisit le modèle qui
répond aux commentaires. Il est mémorisé par fournisseur ; sans choix, c’est le
modèle du chat. Le choix ne vaut que pour ces tours : la question et chaque
réponse dans un fil partent dans la conversation déjà ouverte, sans en créer
de nouvelle.

| Fichier | Rôle |
| --- | --- |
| `src/piecemaker/docx/useCommentQuestions.ts` | Envoi, suivi du tour, réponse dans le fil |
| `src/piecemaker/docx/commentQuestions.ts` | Stockage local, prompt, lecture du tour |
| `src/piecemaker/chat/useDocxCommentQuestions.ts` | Passage par le composeur du chat |
| `src/modules/chat/ChatInterface.tsx` | Un import et un appel de hook |

- La question passe par le composeur : même modèle, mêmes permissions, même file
  d'attente. Le chat refuse l'envoi si un message y attend déjà.
- Le prompt contient l'identifiant du commentaire (`cN`, celui de `docx comments
  list`), le passage commenté, son paragraphe et la question. Une phrase finale
  dit que la réponse du chat est copiée dans le commentaire, et que le document
  reste intact jusqu’au clic sur une option. Les réponses peuvent ajouter des options au même fil.
- Ce prompt part sans la consigne de citation du Harness Legal
  (`citation-instructions.ts`) : la réponse n'a donc ni marqueurs ni liste
  Sources vérifiée.
- Un script retrouve le tour par le texte du prompt, envoyé après la question. Le
  sondage a lieu toutes les 3 s, seulement tant qu'une question est en attente.
- `protect-originals.mjs` autorise sans demande, pour Claude, les lectures `docx`
  d'un document du dossier (`read`, `find`, `outline`, `wc`, `comments list`).
  Pendant une autre demande d'autorisation, la carte affiche seulement « répond… ».
- Pendant le tour, le texte partiel s'affiche dans la carte du commentaire. À la
  fin, le texte de l'assistant devient une réponse du fil, signée du fournisseur.
  Il est donc enregistré dans le `.docx` et visible dans Word.
- La question en attente survit à un rechargement (`localStorage`). Elle est
  oubliée après 7 jours si le document n'est pas rouvert.
- Une bannière signale un envoi refusé, une question non reçue après 10 min, une
  réponse vide ou une copie impossible. Le chat refuse aussi l'envoi pendant un
  travail en arrière-plan, pour ne pas ouvrir son dialogue à la place de l'avocat.
- La même case s'ajoute au champ de réponse d'un fil. La réponse part avec le
  passage et les messages précédents du fil ; l'assistant répond dans ce fil.
  Toute réponse manuelle déclenche l'enregistrement du `.docx`.
- Limite : seul le texte de l'assistant est repris, sans les outils.
- La skill `docx-cli` demande de signer avec `DOCX_AUTHOR` (nom du fournisseur).
  Elle signale aussi que `docx edit` sur un intervalle vide n'est jamais suivi
  (docx 0.28.0, même avec `--track`) : l'assistant remplace le mot voisin.

## 3. Enregistrement et reprise

Le dossier `.piecemaker/word/<UUID>/` contient `review.json`, `sources.json` et les versions antérieures.
La version active reste le fichier ouvert. Le catalogue `documents.json` associe son UUID au volume, au numéro de fichier et à sa date de création.
Un renommage sur le même volume conserve cette identité. Une copie reçoit un autre UUID.
Un programme externe qui remplace le fichier peut aussi changer cette identité.
Une réécriture externe sur place peut au contraire conserver cette identité. Le contrôle des notes vérifie aussi leur empreinte.

La migration copie les anciens registres sans les supprimer. Si une revue existe, son empreinte doit correspondre au document.
Pour un ancien registre de sources seul, le chemin doit correspondre et le fichier doit être antérieur au registre.
En cas de doute, les anciens fichiers restent disponibles à leur emplacement initial.

Le serveur exige `If-Match` pour modifier un document existant.
En cas de conflit, l’éditeur conserve la saisie et propose de recharger ou de confirmer le remplacement.
Le journal `transactions/` permet de terminer l’installation des métadonnées après interruption si le nouveau fichier est toujours en place.

Dans les répertoires nommés « Pièces », « Pièces originales » ou « Originaux », le volet commence en lecture seule.
L’avocat peut autoriser explicitement la modification. L’adaptateur du terminal exige une copie de travail.
Cette convention de noms ne reconnaît pas toutes les pièces reçues. Elle ne bloque pas les programmes externes.
