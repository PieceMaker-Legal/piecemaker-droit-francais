export type Flag = 'green' | 'yellow' | 'red' | 'grey';

export type ColumnFormat = 'text' | 'list' | 'date' | 'amount' | 'yes_no' | 'tags';

/** Colonne dont la réponse s'applique à la pièce : la renommer ou la ranger dans un sous-dossier. */
export type ColumnAction = 'rename' | 'move' | 'custom' | 'classify';

export const COLUMN_ACTIONS: { value: ColumnAction; label: string }[] = [
  { value: 'rename', label: 'Renommer la pièce' },
  { value: 'move', label: 'Ranger la pièce' },
  { value: 'custom', label: 'Action personnalisée' },
];

export type TemplateColumn = {
  name: string;
  prompt: string;
  format: ColumnFormat;
  tags?: string[];
  action?: ColumnAction;
  customAction?: string;
};

export type ClassificationFolder = { name: string; explanation: string; type?: string };

export const DEFAULT_CLASSIFICATION: ClassificationFolder[] = [
  { name: 'Projets', explanation: 'Documents de travail.' },
  { name: 'Pièces', explanation: 'Tous les documents qui sont à la base du dossier.' },
  { name: 'Archives', explanation: 'Documents à ne plus utiliser, projets abandonnés.' },
  { name: 'Notes et recherches', explanation: 'Notes et recherches.' },
];

export type ClassificationTreeRow = ClassificationFolder & { depth: number };

export function classificationTreeRows(folders: ClassificationFolder[]): ClassificationTreeRow[] {
  const known = new Set(folders.map((folder) => folder.name));
  const parentOf = (name: string): string => {
    for (let cut = name.lastIndexOf('/'); cut > 0; cut = name.lastIndexOf('/', cut - 1)) {
      if (known.has(name.slice(0, cut))) return name.slice(0, cut);
    }
    return '';
  };
  const childrenOf = (parent: string, depth: number): ClassificationTreeRow[] => folders
    .filter((folder) => parentOf(folder.name) === parent)
    .flatMap((folder) => [
      { ...folder, depth, name: parent ? folder.name.slice(parent.length + 1) : folder.name },
      ...childrenOf(folder.name, depth + 1),
    ]);
  return childrenOf('', 0);
}

export function classificationFolders(rows: ClassificationTreeRow[]): ClassificationFolder[] {
  const ancestors: string[] = [];
  return rows.flatMap((row) => {
    const name = row.name.trim();
    ancestors.length = row.depth;
    ancestors[row.depth] = name;
    return name ? [{ name: ancestors.filter(Boolean).join('/'), explanation: row.explanation, ...(row.type ? { type: row.type } : {}) }] : [];
  });
}

export function classificationSubtreeEnd(rows: ClassificationTreeRow[], index: number): number {
  let end = index + 1;
  while (end < rows.length && rows[end].depth > rows[index].depth) end += 1;
  return end;
}

export function classificationColumn(folders: ClassificationFolder[], name = 'Classement'): TemplateColumn {
  const lines = folders.map((folder) => `- ${folder.name}${folder.explanation ? ` : ${folder.explanation}` : ''}`);
  return {
    name,
    prompt: `Dans quel dossier de l’arborescence faut-il classer ce document ? Choisis un seul dossier et réponds par son nom exact. Un nom avec « / » est un sous-dossier : choisis le sous-dossier qui convient plutôt que son dossier parent, et réponds par le chemin complet (par exemple « Pièces/Contrats »).\n${lines.join('\n')}`,
    format: 'tags',
    tags: folders.map((folder) => folder.name),
    action: 'classify',
  };
}

export function classifyColumn<T extends TemplateColumn>(columns: T[]): T | undefined {
  return columns.find((column) => column.action === 'classify');
}

export type Template = {
  id: string;
  name: string;
  description: string;
  columns: TemplateColumn[];
  updatedAt: string;
};

export type ReviewColumn = TemplateColumn & { index: number };

export type ReviewDocument = {
  source: string;
  copy: string;
  chars: number;
};

export type RowStatus = 'pending' | 'running' | 'done' | 'error' | 'cancelled';

export type ReviewRow = {
  id: string;
  label: string;
  title?: Cell;
  documents: ReviewDocument[];
  status: RowStatus;
  mode?: 'inline' | 'path';
  error?: string;
  startedAt?: string;
  finishedAt?: string;
  corrections?: number;
  decision?: string;
  aliases?: string[];
  /** Tri des pièces : chemin de la pièce originale, relatif au dossier. */
  piece?: string;
  applied?: { at: string; from: string };
};

export type TextRange = { start: number; end: number };

export type CellCitation = {
  document: string;
  quote: string;
  verified: boolean;
  ranges?: TextRange[];
};

export type Cell = {
  summary: string;
  flag: Flag;
  reasoning: string;
  citations?: CellCitation[];
  /** Réponse corrigée à la main : elle n'a pas à être étayée par une citation. */
  edited?: boolean;
  /** Réponse vérifiée par l'avocat : une ligne liée à une prémisse compte alors comme pièce de source humaine. */
  checked?: { at: string };
};

export type CitationSource = {
  document: string;
  link: string | null;
  quote: string;
  verified: boolean;
  text: string;
  offset: number;
  length: number;
  ranges: TextRange[];
};

export const MAX_CITATION_CORRECTIONS = 3;

export type Provider = 'claude' | 'codex' | 'mistral';

export const DEFAULT_PROVIDER: Provider = 'mistral';

export const DEFAULT_MODEL: Record<Provider, string> = { claude: 'haiku', codex: '', mistral: 'mistral-small' };

const modelFamily = (value: string) => value.replace(/-(latest|\d[\d.]*)$/, '');

export function matchModel(options: { value: string }[], preferred: string | null | undefined, fallback: string) {
  if (!preferred) return fallback;
  return options.find((option) => option.value === preferred)?.value
    ?? options.find((option) => modelFamily(option.value) === modelFamily(preferred))?.value
    ?? fallback;
}

export const INDEX_MODEL: Record<Provider, string> = { claude: 'sonnet', codex: '', mistral: 'mistral-medium-3.5' };

export type ReviewStatus = 'running' | 'done' | 'partial' | 'cancelled' | 'interrupted';

export type ReviewCategory = 'documents' | 'recherche-juridique' | 'tri-pieces';

export const CATEGORY_LABELS: Record<ReviewCategory, string> = {
  documents: 'Analyse de documents',
  'recherche-juridique': 'Recherche juridique',
  'tri-pieces': 'Tri des pièces',
};

export function reviewCategory(review: { category?: unknown }): ReviewCategory {
  return review.category === 'recherche-juridique' || review.category === 'tri-pieces' ? review.category : 'documents';
}

export function hasActions(columns: TemplateColumn[]): boolean {
  return columns.some((column) => column.action === 'rename' || column.action === 'move');
}

export type ResearchUpdate = {
  searchedAt: string;
  since: string;
  found: number;
  added: number;
};

export type ReviewResearch = {
  query: string;
  criteria: string[];
  dispositifOnly: boolean;
  total: number;
  filters?: ResearchFilters;
  searchedAt?: string;
  updates?: ResearchUpdate[];
};

export const UPDATE_MARGIN_MONTHS = 6;

export function lastSearchDate(review: Pick<Review, 'createdAt' | 'research'>): string {
  return review.research?.searchedAt ?? review.createdAt;
}

export function defaultUpdateSince(review: Pick<Review, 'createdAt' | 'research'>): string {
  const since = new Date(lastSearchDate(review));
  since.setMonth(since.getMonth() - UPDATE_MARGIN_MONTHS);
  const value = since.toISOString().slice(0, 10);
  const start = review.research?.filters?.dateDebut ?? '';
  return start > value ? start : value;
}

export type Review = {
  draftId?: string;
  version: 1;
  title: string;
  templateName: string;
  category?: ReviewCategory;
  research?: ReviewResearch;
  projectPath: string;
  createdAt: string;
  updatedAt: string;
  provider: Provider;
  model: string;
  concurrency: number;
  columns: ReviewColumn[];
  rows: ReviewRow[];
  cells: Record<string, Record<string, Cell>>;
};

export type ReviewSummary = {
  draftId?: string;
  project: string;
  file: string;
  title: string;
  templateName: string;
  category: ReviewCategory;
  query?: string;
  createdAt: string;
  status: ReviewStatus;
  rowCount: number;
  doneCount: number;
  columnCount: number;
  provider: Provider;
  model: string;
  updatable?: boolean;
  searchedAt?: string;
};

export type ReviewDetail = {
  project: string;
  file: string;
  status: ReviewStatus;
  review: Review;
};

export type MarkdownDocument = {
  path: string;
  size: number;
  modifiedAt: string;
};

export type RowRequest = {
  label: string;
  documents: string[];
  piece?: string;
};

export type Draft = {
  id: string;
  project: string;
  title: string;
  templateName: string;
  columns: TemplateColumn[];
  rows: RowRequest[];
  mode?: 'recherche';
  research?: Partial<ResearchFilters>;
  provider?: Provider;
  model?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateReviewRequest = {
  project: string;
  templateId?: string;
  templateName?: string;
  columns?: TemplateColumn[];
  title: string;
  rows: RowRequest[];
  provider: Provider;
  model: string;
  concurrency: number;
  proxyOrigin: string;
};

export type ExportFormat = 'docx' | 'pdf';

export type ExportResult = {
  path: string;
  filename: string;
  base64: string;
};

export const FLAGS: Flag[] = ['green', 'yellow', 'red', 'grey'];

export const FLAG_LABELS: Record<Flag, string> = {
  green: 'Standard ou favorable',
  yellow: 'À surveiller',
  red: 'Problématique ou défavorable',
  grey: 'Neutre ou non trouvé',
};

export const FLAG_COLORS: Record<Flag, string> = {
  green: '#16a34a',
  yellow: '#ca8a04',
  red: '#dc2626',
  grey: '#9ca3af',
};

export const COLUMN_FORMATS: { value: ColumnFormat; label: string }[] = [
  { value: 'text', label: 'Texte' },
  { value: 'list', label: 'Liste' },
  { value: 'date', label: 'Date' },
  { value: 'amount', label: 'Montant' },
  { value: 'yes_no', label: 'Oui / Non' },
  { value: 'tags', label: 'Étiquettes' },
];

export const REVIEW_FOLDER = 'Tabular Review';
export const DOCS_FOLDER = 'docs';

export function reviewStatusLabel(status: ReviewStatus): string {
  return {
    running: 'En cours',
    done: 'Terminée',
    partial: 'Terminée avec erreurs',
    cancelled: 'Annulée',
    interrupted: 'Interrompue',
  }[status];
}

export const EMPTY_CELL_SUMMARY = 'Non traité';
export const NOT_FOUND_SUMMARY = 'Non trouvé';

export function citationRequired(cell: Cell): boolean {
  const summary = cell.summary.trim();
  return summary !== EMPTY_CELL_SUMMARY && summary.replace(/[.\s]+$/, '').toLowerCase() !== NOT_FOUND_SUMMARY.toLowerCase();
}

export function citationIssue(cell: Cell): 'missing' | 'unverified' | null {
  if (cell.edited || !citationRequired(cell)) return null;
  if (!cell.citations?.length) return 'missing';
  return cell.citations.some((citation) => !citation.verified) ? 'unverified' : null;
}

/** Même document, au chemin près : les sessions citent parfois le seul nom du fichier. */
export function sameDocument(left: string, right: string): boolean {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/\\/g, '/');
  const a = normalize(left);
  const b = normalize(right);
  return a === b || a.split('/').pop() === b.split('/').pop();
}

/** Réponse positive : trouvée, et « Oui » pour une question Oui / Non. Seules ces lignes établissent une prémisse liée. */
export function isPositiveCell(column: Pick<ReviewColumn, 'format'>, cell: Cell | undefined): cell is Cell {
  if (!isCellFilled(cell) || !citationRequired(cell)) return false;
  return column.format !== 'yes_no' || /^oui\b/i.test(cell.summary.trim());
}

/** Auteur d'une réponse : humain si l'avocat l'a vérifiée ou corrigée, agent sinon. */
export const cellAuthor = (cell: Cell): 'human' | 'agent' => cell.checked || cell.edited ? 'human' : 'agent';

export function isCellFilled(cell: Cell | undefined): cell is Cell {
  return Boolean(cell) && cell!.summary.trim() !== '' && cell!.summary !== EMPTY_CELL_SUMMARY;
}

export function emptyColumns(review: Review, rowId: string, columns?: number[]): number[] {
  const wanted = columns ?? review.columns.map((column) => column.index);
  return wanted.filter((index) => review.columns.some((column) => column.index === index) && !isCellFilled(review.cells[rowId]?.[String(index)]));
}

export type RunRequest = {
  project: string;
  file: string;
  rowId?: string;
  column?: number;
  replace?: boolean;
  proxyOrigin: string;
};

/** Nom affiché du Case index du dossier (la revue tabulaire de toutes les pièces) : seul endroit à changer pour le renommer. */
export const CASE_INDEX_NAME = 'Case index';
/** Forme courte, pour les onglets et boutons. */
export const CASE_INDEX_SHORT = 'Case index';
export const INDEX_TEMPLATE_NAME = CASE_INDEX_NAME;
/** Anciens noms du Case index, encore reconnus dans les fichiers existants. */
export const LEGACY_INDEX_NAMES: readonly string[] = ['Index', 'Chronologie'];

export function withIndexName<T extends { title: string; templateName: string }>(entry: T): T {
  return {
    ...entry,
    title: LEGACY_INDEX_NAMES.includes(entry.title) ? CASE_INDEX_NAME : entry.title,
    templateName: LEGACY_INDEX_NAMES.includes(entry.templateName) ? CASE_INDEX_NAME : entry.templateName,
  };
}

export function isCaseIndex(entry: { title: string; templateName: string; category?: unknown; mode?: unknown }): boolean {
  if (entry.category === 'recherche-juridique' || entry.mode === 'recherche') return false;
  return [entry.templateName, entry.title].some((name) => name === CASE_INDEX_NAME || LEGACY_INDEX_NAMES.includes(name));
}

export const OPEN_EVENT = 'piecemaker:tabular-review-open';
export const PENDING_TARGET_KEY = '__piecemakerTabularReviewTarget';
export const SHOW_EVENT = 'piecemaker:tabular-review-show';
export const PENDING_SHOW_KEY = '__piecemakerTabularReviewShow';
export const PANEL_FOCUS_EVENT = 'piecemaker:panel-focus';

export type ResearchSource = 'cassation' | 'appel' | 'conseil_etat' | 'caa' | 'premiere_instance';

export type BulletinPublication = 'TOUS' | 'PUBLIE' | 'INEDIT';

export type LebonPublication = 'TOUS' | 'PUBLIE' | 'NON_PUBLIE';

export type ResearchFilters = {
  query: string;
  sources: ResearchSource[];
  matieres: string[];
  publicationBulletin: BulletinPublication;
  sieges: string[];
  publicationConseilEtat: LebonPublication;
  villesCaa: string[];
  publicationCaa: LebonPublication;
  typesPremiereInstance: string[];
  dateDebut: string;
  dateFin: string;
  dispositifOnly: boolean;
};

export type Option = { value: string; label: string };

export const RESEARCH_SOURCES: { value: ResearchSource; label: string }[] = [
  { value: 'cassation', label: 'Cour de cassation' },
  { value: 'appel', label: 'Cours d’appel' },
  { value: 'conseil_etat', label: 'Conseil d’État' },
  { value: 'caa', label: 'Cours administratives d’appel' },
  { value: 'premiere_instance', label: 'Première instance' },
];

export const CASSATION_MATIERES: Option[] = [
  { value: 'CIVIL', label: 'Civil' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'PENAL', label: 'Pénal (chambre criminelle)' },
  { value: 'SOCIAL', label: 'Social' },
];

export const BULLETIN_PUBLICATIONS: { value: BulletinPublication; label: string }[] = [
  { value: 'TOUS', label: 'Toutes' },
  { value: 'PUBLIE', label: 'Publiées au Bulletin' },
  { value: 'INEDIT', label: 'Inédites' },
];

export const LEBON_PUBLICATIONS: { value: LebonPublication; label: string }[] = [
  { value: 'TOUS', label: 'Toutes' },
  { value: 'PUBLIE', label: 'Publiées au recueil Lebon' },
  { value: 'NON_PUBLIE', label: 'Non publiées' },
];

export const APPEL_SIEGES: Option[] = [
  ['AGEN', 'Agen'], ['AIX-PROVENCE', 'Aix-en-Provence'], ['AMIENS', 'Amiens'], ['ANGERS', 'Angers'], ['BASSE-TERRE', 'Basse-Terre'],
  ['BASTIA', 'Bastia'], ['BESANCON', 'Besançon'], ['BORDEAUX', 'Bordeaux'], ['BOURGES', 'Bourges'], ['CAEN', 'Caen'],
  ['CAYENNE', 'Cayenne'], ['CHAMBERY', 'Chambéry'], ['COLMAR', 'Colmar'], ['DIJON', 'Dijon'], ['DOUAI', 'Douai'],
  ['FORT-DE-FRANCE', 'Fort-de-France'], ['GRENOBLE', 'Grenoble'], ['LIMOGES', 'Limoges'], ['LYON', 'Lyon'], ['METZ', 'Metz'],
  ['MONTPELLIER', 'Montpellier'], ['NANCY', 'Nancy'], ['NIMES', 'Nîmes'], ['NOUMEA', 'Nouméa'], ['ORLEANS', 'Orléans'],
  ['PAPEETE', 'Papeete'], ['PARIS', 'Paris'], ['PAU', 'Pau'], ['POITIERS', 'Poitiers'], ['REIMS', 'Reims'],
  ['RENNES', 'Rennes'], ['RIOM', 'Riom'], ['ROUEN', 'Rouen'], ['ST-DENIS-REUNION', 'Saint-Denis de La Réunion'], ['TOULOUSE', 'Toulouse'],
  ['VERSAILLES', 'Versailles'],
].map(([value, label]) => ({ value, label }));

export const CAA_VILLES: Option[] = [
  ['BORDEAUX', 'Bordeaux'], ['DOUAI', 'Douai'], ['LYON', 'Lyon'], ['MARSEILLE', 'Marseille'], ['NANCY', 'Nancy'],
  ['NANTES', 'Nantes'], ['PARIS', 'Paris'], ['TOULOUSE', 'Toulouse'], ['VERSAILLES', 'Versailles'],
].map(([value, label]) => ({ value, label }));

export const PREMIERE_INSTANCE_TYPES: Option[] = [
  ['TRIBUNAL_JUDICIAIRE', 'Tribunal judiciaire'],
  ['TRIBUNAL_GRANDE_INSTANCE', 'Tribunal de grande instance'],
  ['TRIBUNAL_INSTANCE', 'Tribunal d’instance'],
  ['TRIBUNAL_COMMERCE', 'Tribunal de commerce'],
  ['CONSEIL_PRUDHOMMES', 'Conseil de prud’hommes'],
  ['TRIBUNAL_CORRECTIONNEL', 'Tribunal correctionnel'],
  ['TRIBUNAL_SECURITE_SOCIALE', 'Tribunal des affaires de sécurité sociale'],
  ['TRIBUNAL_BAUX_RURAUX', 'Tribunal paritaire des baux ruraux'],
  ['JURIDICTION_PROXIMITE', 'Juridiction de proximité'],
  ['OUTRE_MER', 'Juridictions d’outre-mer'],
  ['TRIBUNAL_CONFLITS', 'Tribunal des conflits'],
].map(([value, label]) => ({ value, label }));

export const RESEARCH_LIMIT = 500;
export const RESEARCH_PAGE_SIZE = 10;

export type ResearchPhase = 'counting' | 'listing' | 'downloading' | 'done' | 'too_broad' | 'error' | 'cancelled';

export type ResearchCount = { source: ResearchSource; total: number; legifrance?: number; judilibre?: number };

export type ResearchOrigin = 'legifrance' | 'judilibre';

export type ZoneOrigin = 'judilibre' | 'formules';

export type ResearchTarget = {
  project: string;
  file: string;
  title: string;
  since: string;
};

export type ResearchState = {
  id: string;
  phase: ResearchPhase;
  filters: ResearchFilters;
  update?: ResearchTarget;
  counts: ResearchCount[];
  total: number;
  listed: number;
  skipped: number;
  downloaded: number;
  kept: number;
  excluded: number;
  undetected: number;
  failed: number;
  unmatched?: number;
  error?: string;
  warnings?: string[];
  createdAt: string;
};

export type ResearchZone = 'motifs' | 'dispositif' | 'absente' | 'integral';

export type ResearchDecision = {
  id: string;
  rank: number;
  kept: boolean;
  title: string;
  source: ResearchSource;
  date: string;
  importance: string;
  titrage: string;
  analysis: string;
  analysisKind: 'analyse' | 'extrait' | 'aucune';
  zone: ResearchZone;
  zoneOrigin?: ZoneOrigin;
  origin?: ResearchOrigin;
  aliases?: string[];
  link: string;
  chars: number;
  error?: string;
};

export type ResearchView = 'kept' | 'excluded';

export type ResearchPage = {
  state: ResearchState;
  view: ResearchView;
  page: number;
  pageCount: number;
  count: number;
  items: ResearchDecision[];
};

export type ResearchText = {
  id: string;
  zone: ResearchZone;
  zoneOrigin?: ZoneOrigin;
  retained: string;
  full: string;
};

export const ZONE_LABELS: Record<ResearchZone, string> = {
  motifs: 'Motifs et dispositif',
  dispositif: 'Dispositif seul (motifs non repérés)',
  absente: 'Partie du juge non repérée : texte intégral conservé',
  integral: 'Texte intégral',
};

export const ZONE_ORIGIN_LABELS: Record<ZoneOrigin, string> = {
  judilibre: 'découpage officiel Judilibre',
  formules: 'repérage par formules',
};

export const ORIGIN_LABELS: Record<ResearchOrigin, string> = {
  legifrance: 'Légifrance',
  judilibre: 'Judilibre',
};

export function researchCriteria(filters: ResearchFilters): string[] {
  const label = (options: Option[], values: string[]) => values.map((value) => options.find((option) => option.value === value)?.label ?? value).join(', ');
  const lower = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);
  const criteria: string[] = [];
  for (const source of filters.sources) {
    const name = RESEARCH_SOURCES.find((entry) => entry.value === source)?.label ?? source;
    const details: string[] = [];
    if (source === 'cassation') {
      details.push(label(CASSATION_MATIERES, filters.matieres));
      if (filters.publicationBulletin !== 'TOUS') details.push(lower(BULLETIN_PUBLICATIONS.find((entry) => entry.value === filters.publicationBulletin)!.label));
    }
    if (source === 'appel' && filters.sieges.length) details.push(label(APPEL_SIEGES, filters.sieges));
    if (source === 'conseil_etat' && filters.publicationConseilEtat !== 'TOUS') details.push(lower(LEBON_PUBLICATIONS.find((entry) => entry.value === filters.publicationConseilEtat)!.label));
    if (source === 'caa') {
      if (filters.villesCaa.length) details.push(label(CAA_VILLES, filters.villesCaa));
      if (filters.publicationCaa !== 'TOUS') details.push(lower(LEBON_PUBLICATIONS.find((entry) => entry.value === filters.publicationCaa)!.label));
    }
    if (source === 'premiere_instance') details.push(label(PREMIERE_INSTANCE_TYPES, filters.typesPremiereInstance));
    criteria.push(details.filter(Boolean).length ? `${name} (${details.filter(Boolean).join(' ; ')})` : name);
  }
  if (filters.dateDebut || filters.dateFin) criteria.push(`Période : ${filters.dateDebut || '…'} → ${filters.dateFin || '…'}`);
  if (filters.dispositifOnly) criteria.push('Recherche dans le dispositif uniquement');
  return criteria;
}

export const DOCUMENT_TITLE_INDEX = -1;

export function isDocumentTypeColumn(column: Pick<TemplateColumn, 'name'>): boolean {
  return ['nature', 'type de pièce', 'type de document'].includes(column.name.trim().toLocaleLowerCase('fr'));
}

export function documentTitleCell(review: Pick<Review, 'columns' | 'cells'>, row: ReviewRow): Cell | undefined {
  const column = review.columns.find((entry) => typeof entry?.name === 'string' && ['titre', 'intitulé', 'titre du document', 'nom du document'].includes(entry.name.trim().toLocaleLowerCase('fr')));
  const cell = row.title || (column ? review.cells[row.id]?.[column.index] : undefined);
  return cell && isCellFilled(cell) && citationRequired(cell) ? cell : undefined;
}

export function documentTitle(review: Pick<Review, 'columns' | 'cells'>, row: ReviewRow): string {
  return documentTitleCell(review, row)?.summary.trim() || row.label;
}
