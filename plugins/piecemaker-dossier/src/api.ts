import type { ReviewPlan, ReviewProvider, ReviewReport, ReviewState } from '../../../shared/piecemaker/mapping-review.js';
import { authenticatedFetch, type ApiRequestOptions } from '../../../src/shared/authToken.js';
import type { KnowledgeSnapshot, KnowledgeUpdateOperation } from './types.js';

export type KnowledgeDocumentPreview = { path: string; content: string };
export type InstitutionalTerms = { file: string; terms: string[] };
export type ScanJob = {
  id: string;
  projectId: string;
  state: 'running' | 'done' | 'error' | 'cancelled' | 'ocr-required';
  percent: number;
  error: string | null;
  ocrRequired?: { files: string[] } | null;
};
export type CompanyDirector = { name: string; role: string };
export type CompanySearchFields = {
  legalName: string;
  legalForm: string;
  status: string;
  siren: string;
  siret: string;
  vat: string;
  legalFormCode: string;
  naf: string;
  creationDate: string;
  category: string;
  capital?: string;
  address: string;
  directors: CompanyDirector[];
  finances: string[];
  source: string;
};
export type CompanySearchResult = {
  name: string;
  siren: string;
  summary: string;
  url: string;
  details: string;
  fields: CompanySearchFields;
};
export type BodaccAnnouncement = {
  id: string;
  datePublication: string;
  typeAvis: string;
  familleAvis: string;
  commercant: string;
  ville: string;
  tribunal: string;
  jugement: string;
  acte: string;
  url: string;
};
export type BodaccSearchResult = {
  siren: string;
  total: number;
  alertes: string[];
  annonces: BodaccAnnouncement[];
  reportPath: string;
};
export type CaseSummary = { projectId: string; name: string; mappings: number };
type RepositoryCase = { path: string; location: string };
type RepositoryOverview = { folders?: RepositoryCase[] };
type RegisteredCase = { folder: RepositoryCase };

const BASE = '/api/piecemaker/knowledge';
const PIECEMAKER_BASE = '/api/piecemaker';

async function request<T>(base: string, path: string, init: ApiRequestOptions = {}): Promise<T> {
  const response = await authenticatedFetch(`${base}${path}`, init);
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Erreur ${response.status}`);
  return data;
}

const ETAPES_BASE = '/api/piecemaker/etapes';

export const etapesApi = {
  read: (projectPath: string) => request<{ mappingValide?: string }>(ETAPES_BASE, `/dossier?projectPath=${encodeURIComponent(projectPath)}`),
  validateMapping: (projectPath: string) => request<{ mappingValide?: string }>(ETAPES_BASE, '/dossier', { method: 'POST', body: JSON.stringify({ projectPath, mappingValide: true }) }),
};

export type ClassificationFolder = { name: string; explanation: string; type?: string };

const CLASSIFICATION_BASE = '/api/plugins/piecemaker-tabular-review/rpc';

export const tabularReviewRpc = (method: string, path: string, body?: unknown) => request(CLASSIFICATION_BASE, path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

export type ClassificationState = { folders: ClassificationFolder[]; fichier?: string; lignes?: Record<string, { debut: number; fin: number }>; total?: number; proposition?: { dossiers: ClassificationFolder[]; motif: string; date: string } | null };

export const classificationApi = {
  read: (project: string) => request<ClassificationState>(CLASSIFICATION_BASE, `/classification?project=${encodeURIComponent(project)}`),
  dropProposal: (project: string) => request<ClassificationState>(CLASSIFICATION_BASE, `/classification/proposition?project=${encodeURIComponent(project)}`, { method: 'DELETE' }),
  save: (project: string, folders: ClassificationFolder[]) => request(CLASSIFICATION_BASE, '/classification', { method: 'PUT', body: JSON.stringify({ project, folders }) }),
};

const query = (projectId: string): string => `?projectId=${encodeURIComponent(projectId)}`;
const caseReferences = new Map<string, Promise<string>>();

function caseReference(projectPath: string): Promise<string> {
  const existing = caseReferences.get(projectPath);
  if (existing) return existing;
  const pending = request<RepositoryOverview>(PIECEMAKER_BASE, '/repository')
    .then(async (overview) => {
      const registered = overview.folders?.find((entry) => entry.location === projectPath);
      if (registered) return registered.path;
      const result = await request<RegisteredCase>(PIECEMAKER_BASE, '/repository/cases/selected', { method: 'POST', body: JSON.stringify({ folder: projectPath }) });
      return result.folder.path;
    })
    .catch((error) => {
      caseReferences.delete(projectPath);
      throw error;
    });
  caseReferences.set(projectPath, pending);
  return pending;
}

export const reviewApi = {
  status: (projectId: string) => request<ReviewState>(BASE, '/review/status' + query(projectId)),
  plan: (projectId: string) => request<ReviewPlan>(BASE, '/review/plan', { method: 'POST', body: JSON.stringify({
    projectId, models: Object.fromEntries(['claude', 'codex', 'mistral'].map(provider => [provider, window.localStorage.getItem(provider + '-model') || ''])),
  }) }),
  run: (projectId: string, revision: string, choice: ReviewProvider, signal: AbortSignal) =>
    request<ReviewReport>(BASE, '/review/run', { method: 'POST', signal, body: JSON.stringify({ projectId, revision, ...choice }) }),
  validate: (projectId: string, { revision, provider, model }: ReviewReport, selected: number[], forms: Record<string, string>) =>
    request<{ mappingValide?: string }>(BASE, '/review/validate', { method: 'POST', body: JSON.stringify({ projectId, revision, provider, model, selected, forms }) }),
};

export const knowledgeApi = {
  graph: (projectId: string) => request<KnowledgeSnapshot>(BASE, `/graph${query(projectId)}`),
  version: () => request<{ version: number }>(BASE, '/version'),
  projects: () => request<{ projects: CaseSummary[] }>(BASE, '/projects'),
  document: async (projectPath: string, path: string) => {
    if (!projectPath) throw new Error('Le chemin du dossier CloudCLI est indisponible.');
    const reference = await caseReference(projectPath);
    return request<KnowledgeDocumentPreview>(PIECEMAKER_BASE, `/repository/document?case=${encodeURIComponent(reference)}&path=${encodeURIComponent(path)}`);
  },
  scan: (projectId: string) => request<{ job: ScanJob }>(BASE, '/scan', { method: 'POST', body: JSON.stringify({ projectId, ocrMissing: 'ask' }) }),
  scanJob: (jobId: string, projectId: string) => request<{ job: ScanJob | null }>(BASE, `/scan/job?id=${encodeURIComponent(jobId)}&projectId=${encodeURIComponent(projectId)}`),
  cancelScan: (jobId: string, projectId: string) => request<{ job: ScanJob | null }>(BASE, '/scan/cancel', { method: 'POST', body: JSON.stringify({ id: jobId, projectId }) }),
  searchCompanies: (queryText: string) => request<{ query: string; results: CompanySearchResult[] }>(PIECEMAKER_BASE, '/company-search', { method: 'POST', body: JSON.stringify({ query: queryText }) }),
  searchBodacc: (projectPath: string, siren: string, siret: string) => request<BodaccSearchResult>(PIECEMAKER_BASE, '/bodacc-search', { method: 'POST', body: JSON.stringify({ projectPath, siren, siret }) }),
  rename: (projectId: string, path: string, name: string) => request<{ previous: string; current: string; markdown: string | null }>(BASE, '/rename', { method: 'POST', body: JSON.stringify({ projectId, path, name }) }),
  update: (projectId: string, operations: KnowledgeUpdateOperation[]) => request(BASE, '/update', { method: 'POST', body: JSON.stringify({ projectId, operations }) }),
  ensureAgentInstructions: (projectId: string) => request<{ ok: true; created: string[] }>(PIECEMAKER_BASE, '/agent-instructions', { method: 'POST', body: JSON.stringify({ projectId }) }),
  institutionalTerms: () => request<InstitutionalTerms>(PIECEMAKER_BASE, '/institutional-terms'),
  saveInstitutionalTerms: (terms: string[]) => request<InstitutionalTerms>(PIECEMAKER_BASE, '/institutional-terms', { method: 'PUT', body: JSON.stringify({ terms }) }),
};
