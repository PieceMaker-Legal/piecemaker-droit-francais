import fs from 'node:fs';
import http from 'node:http';

import type { CreateReviewRequest, RowRequest } from '../shared.js';
import { emptyColumns } from '../shared.js';
import { assistant } from './assistant.js';
import { listMarkdownDocuments } from './documents.js';
import { deleteDraft, listDrafts, upsertDraft } from './drafts.js';
import { addClassification, classificationLines, dropClassificationProposal, readClassification, readClassificationProposal, saveClassification } from './classification.js';
import { citationSource } from './citations.js';
import { exportReview } from './export.js';
import { pickFiles } from './picker.js';
import { assertProject, assertReviewFile, protectedProjects, registeredProjects, UserError } from './paths.js';
import { appendResearchUpdate, cancelResearch, createResearchReview, discardResearch, legifranceConfigured, researchPage, researchState, researchText, startResearch, startResearchUpdate, stopAllResearch, updateResearchFilters } from './research.js';
import { appendRows, checkCell, createReview, deleteReview, editCell, listReviews, markApplied, readReview, reviewDetail, saveQuestion, updateReview } from './reviews.js';
import { assertHostOrigin } from './classify.js';
import { cancelJob, isRunning, pendingTasks, queueTasks, stopAllJobs } from './runner.js';
import type { RowTask } from './runner.js';
import { assertModel, assertProvider, launchEnvironment } from './sessions.js';
import { deleteTemplate, findTemplate, normalizeTemplate, readTemplates, upsertTemplate } from './templates.js';

const MAX_BODY = 2 * 1024 * 1024;
const MAX_CONCURRENCY = 8;

type Body = Record<string, unknown>;

function accessSecret(): string | null {
  try {
    const runtime = JSON.parse(fs.readFileSync(new URL('../runtime.json', import.meta.url), 'utf8')) as { secret?: unknown };
    return typeof runtime.secret === 'string' && runtime.secret.length >= 32 ? runtime.secret : null;
  } catch {
    return null;
  }
}

function concurrency(value: unknown): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.min(MAX_CONCURRENCY, Math.max(1, parsed)) : 3;
}

async function createAndLaunch(body: Body) {
  const request = body as unknown as CreateReviewRequest;
  const project = assertProject(request.project);
  const template = Array.isArray(request.columns) ? normalizeTemplate({ name: request.templateName || 'Questions personnalisées', columns: request.columns }) : findTemplate(request.templateId);
  const settings = { draftId: typeof body.draftId === 'string' ? body.draftId : undefined, provider: assertProvider(request.provider), model: assertModel(request.model), concurrency: concurrency(request.concurrency) };
  const environment = await launchEnvironment(request.proxyOrigin, body.language);
  const hostOrigin = assertHostOrigin(body.hostOrigin);
  const { file, review, created } = await createReview(project, template, request.title, request.rows, settings);
  if (!created) return reviewDetail(project, file, isRunning(project, file));
  await queueTasks(project, file, review.rows.map((row) => ({ rowId: row.id })), settings.concurrency, environment, hostOrigin);
  return reviewDetail(project, file, isRunning(project, file));
}

async function adoptModel(project: string, file: string, body: Body) {
  if (body.provider === undefined && body.model === undefined) return;
  const provider = assertProvider(body.provider);
  const model = assertModel(body.model);
  await updateReview(project, file, (current) => {
    current.provider = provider;
    current.model = model;
  });
}

async function retry(body: Body) {
  const project = assertProject(body.project);
  const file = String(body.file ?? '');
  assertReviewFile(project, file);
  const review = await readReview(project, file);
  const running = isRunning(project, file);
  const tasks: RowTask[] = review.rows
    .filter((row) => row.status === 'error' || row.status === 'cancelled' || (!running && (row.status === 'pending' || row.status === 'running')) || emptyColumns(review, row.id).length)
    .map((row) => ({ rowId: row.id }));
  if (!pendingTasks(review, tasks).length) throw new UserError('Toutes les cellules sont déjà remplies : aucune session à lancer.');
  const environment = await launchEnvironment(body.proxyOrigin);
  await adoptModel(project, file, body);
  await queueTasks(project, file, tasks, review.concurrency || 3, environment);
  return reviewDetail(project, file, isRunning(project, file));
}

async function run(body: Body) {
  const project = assertProject(body.project);
  const file = String(body.file ?? '');
  assertReviewFile(project, file);
  const review = await readReview(project, file);
  const rowId = typeof body.rowId === 'string' ? body.rowId : null;
  const column = body.column === undefined || body.column === null ? null : Number(body.column);
  if (rowId !== null && !review.rows.some((row) => row.id === rowId)) throw new UserError('Ligne introuvable.');
  if (column !== null && !review.columns.some((entry) => entry.index === column)) throw new UserError('Colonne introuvable.');
  if (rowId === null && column === null) throw new UserError('Indiquez une cellule, une ligne ou une colonne.');
  const columns = column === null ? undefined : [column];
  const tasks: RowTask[] = (rowId === null ? review.rows.map((row) => row.id) : [rowId]).map((id) => ({ rowId: id, columns }));
  const environment = await launchEnvironment(body.proxyOrigin);
  await adoptModel(project, file, body);
  if (body.replace === true) {
    const targets = new Set(columns ?? review.columns.map((entry) => entry.index));
    await updateReview(project, file, (current) => {
      for (const task of tasks) {
        const cells = current.cells[task.rowId];
        if (!cells) continue;
        for (const index of targets) delete cells[String(index)];
      }
    });
  }
  const queued = await queueTasks(project, file, tasks, review.concurrency || 3, environment);
  if (!queued) throw new UserError('Les cellules demandées sont déjà remplies : aucune session lancée.');
  return reviewDetail(project, file, isRunning(project, file));
}

async function launchResearch(body: Body) {
  const project = assertProject(body.project);
  const settings = { draftId: typeof body.draftId === 'string' ? body.draftId : undefined, provider: assertProvider(body.provider), model: assertModel(body.model), concurrency: concurrency(body.concurrency) };
  const environment = await launchEnvironment(body.proxyOrigin);
  const { file, review } = createResearchReview(project, String(body.id ?? ''), body.title, body.columns, settings);
  await queueTasks(project, file, review.rows.map((row) => ({ rowId: row.id })), settings.concurrency, environment);
  return reviewDetail(project, file, isRunning(project, file));
}

async function appendUpdate(body: Body) {
  const project = assertProject(body.project);
  const file = String(body.file ?? '');
  assertReviewFile(project, file);
  const review = await readReview(project, file);
  const environment = await launchEnvironment(body.proxyOrigin);
  const rows = await appendResearchUpdate(project, file, String(body.id ?? ''));
  if (rows.length) await queueTasks(project, file, rows.map((rowId) => ({ rowId })), review.concurrency || 3, environment);
  return reviewDetail(project, file, isRunning(project, file));
}

function startUpdate(body: Body) {
  const update = (body.update ?? {}) as Body;
  const project = assertProject(update.project);
  const file = String(update.file ?? '');
  assertReviewFile(project, file);
  return startResearchUpdate(project, file, update.since);
}

async function appendPieces(body: Body, resume?: string[]) {
  const project = assertProject(body.project);
  const file = String(body.file ?? '');
  assertReviewFile(project, file);
  const review = await readReview(project, file);
  const environment = await launchEnvironment(body.proxyOrigin, body.language);
  const hostOrigin = assertHostOrigin(body.hostOrigin);
  if (resume) await adoptModel(project, file, body);
  const rows = await appendRows(project, file, body.rows as RowRequest[]);
  const tasks = resume ? [...resume, ...rows] : rows;
  if (tasks.length) await queueTasks(project, file, tasks.map((rowId) => ({ rowId })), review.concurrency || 3, environment, hostOrigin);
  return reviewDetail(project, file, isRunning(project, file));
}

function reviewTarget(body: Body): { project: string; file: string } {
  const project = assertProject(body.project);
  const file = String(body.file ?? '');
  assertReviewFile(project, file);
  return { project, file };
}

function researchRoute(method: string, pathname: string, url: URL, body: Body): Promise<unknown> | unknown {
  const id = url.searchParams.get('id') ?? String(body.id ?? '');
  if (method === 'GET' && pathname === '/research/legifrance') return { configured: legifranceConfigured() };
  if (method === 'POST' && pathname === '/research') return body.update ? startUpdate(body) : startResearch(body);
  if (method === 'GET' && pathname === '/research/state') return researchState(id);
  if (method === 'GET' && pathname === '/research/page') return researchPage(id, url.searchParams.get('page'), url.searchParams.get('view'));
  if (method === 'GET' && pathname === '/research/text') return researchText(id, url.searchParams.get('decision'));
  if (method === 'POST' && pathname === '/research/cancel') return cancelResearch(id);
  if (method === 'POST' && pathname === '/research/discard') return discardResearch(id);
  if (method === 'POST' && pathname === '/research/review') return launchResearch(body);
  if (method === 'POST' && pathname === '/research/append') return appendUpdate(body);
  throw new UserError('Commande inconnue.');
}

function classificationState(project: string) {
  const folders = readClassification(project);
  return { folders, ...classificationLines(project, folders), proposition: readClassificationProposal(project) };
}

async function route(method: string, url: URL, body: Body): Promise<unknown> {
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  if (pathname.startsWith('/research')) return researchRoute(method, pathname, url, body);
  if (method === 'POST' && pathname === '/assistant') return assistant(body, { isRunning, launchAnalysis: createAndLaunch, launchResearch, appendDocuments: (input) => appendPieces(input, input.resume) });
  if (method === 'GET' && pathname === '/classification') return classificationState(assertProject(url.searchParams.get('project')));
  if (method === 'DELETE' && pathname === '/classification/proposition') {
    const project = assertProject(url.searchParams.get('project'));
    dropClassificationProposal(project);
    return classificationState(project);
  }
  if (method === 'PUT' && pathname === '/classification') return { folders: await saveClassification(assertProject(body.project), body.folders) };
  if (method === 'POST' && pathname === '/reviews/classification') {
    const { project, file } = reviewTarget(body);
    await addClassification(project, file);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'GET' && pathname === '/templates') return { templates: readTemplates() };
  if (method === 'PUT' && pathname === '/templates') return { templates: upsertTemplate(body.template) };
  if (method === 'DELETE' && pathname === '/templates') return { templates: deleteTemplate(url.searchParams.get('id')) };
  if (method === 'POST' && pathname === '/drafts/list') {
    const registered = new Set(registeredProjects());
    return { drafts: listDrafts((Array.isArray(body.projects) ? body.projects : []).filter((entry): entry is string => typeof entry === 'string' && registered.has(entry))) };
  }
  if (method === 'PUT' && pathname === '/drafts') return { draft: upsertDraft(body.draft) };
  if (method === 'POST' && pathname === '/drafts/delete') {
    deleteDraft(body.id);
    return { ok: true };
  }
  if (method === 'GET' && pathname === '/protected-projects') return { projects: protectedProjects() };
  if (method === 'GET' && pathname === '/documents') {
    const project = assertProject(url.searchParams.get('project'));
    return { documents: listMarkdownDocuments(project) };
  }
  if (method === 'POST' && pathname === '/documents/pick') return pickFiles(assertProject(body.project));
  if (method === 'POST' && pathname === '/reviews/list') {
    const registered = registeredProjects();
    const projects = (Array.isArray(body.projects) ? body.projects : []).filter((project): project is string => typeof project === 'string' && registered.has(project));
    return { reviews: await listReviews(projects, isRunning) };
  }
  if (method === 'GET' && pathname === '/reviews/item') {
    const project = assertProject(url.searchParams.get('project'));
    const file = url.searchParams.get('file') ?? '';
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'GET' && pathname === '/reviews/citation') {
    const project = assertProject(url.searchParams.get('project'));
    return citationSource(project, url.searchParams.get('file') ?? '', url.searchParams.get('row') ?? '', Number(url.searchParams.get('column')), Number(url.searchParams.get('citation')));
  }
  if (method === 'POST' && pathname === '/reviews') return createAndLaunch(body);
  if (method === 'POST' && pathname === '/reviews/retry') return retry(body);
  if (method === 'POST' && pathname === '/reviews/append') return appendPieces(body);
  if (method === 'POST' && pathname === '/reviews/cell') {
    const { project, file } = reviewTarget(body);
    await editCell(project, file, body.rowId, body.column, body.summary);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'POST' && pathname === '/reviews/check') {
    const { project, file } = reviewTarget(body);
    await checkCell(project, file, body.rowId, body.column, body.checked);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'POST' && pathname === '/reviews/column') {
    const { project, file } = reviewTarget(body);
    await saveQuestion(project, file, body.column, body.prompt, body.title, body.format, body.tags);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'POST' && pathname === '/reviews/research') {
    const { project, file } = reviewTarget(body);
    await updateResearchFilters(project, file, body.filters);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'POST' && pathname === '/reviews/applied') {
    const { project, file } = reviewTarget(body);
    await markApplied(project, file, body.rowId, body.current, body.markdown);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'POST' && pathname === '/reviews/run') return run(body);
  if (method === 'POST' && pathname === '/reviews/cancel') {
    const project = assertProject(body.project);
    const file = String(body.file ?? '');
    assertReviewFile(project, file);
    await cancelJob(project, file);
    return reviewDetail(project, file, isRunning(project, file));
  }
  if (method === 'POST' && pathname === '/reviews/delete') {
    const project = assertProject(body.project);
    const file = String(body.file ?? '');
    assertReviewFile(project, file);
    if (isRunning(project, file)) throw new UserError('Annulez l’analyse tabulaire en cours avant de la supprimer.');
    await deleteReview(project, file);
    return { deleted: true };
  }
  if (method === 'POST' && pathname === '/reviews/export') {
    const project = assertProject(body.project);
    return exportReview(project, String(body.file ?? ''), body.format);
  }
  throw new UserError('Commande inconnue.');
}

async function readBody(request: http.IncomingMessage): Promise<Body> {
  let raw = '';
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw new UserError('Requête trop volumineuse.');
  }
  if (!raw) return {};
  const parsed = JSON.parse(raw) as unknown;
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Body : {};
}

const secret = accessSecret();

const server = http.createServer(async (request, response) => {
  response.setHeader('content-type', 'application/json; charset=utf-8');
  if (!secret || request.headers['x-plugin-secret-access'] !== secret) {
    response.writeHead(403);
    response.end(JSON.stringify({ error: 'Accès refusé.' }));
    return;
  }
  try {
    const body = await readBody(request);
    const result = await route(request.method ?? 'GET', new URL(request.url ?? '/', 'http://localhost'), body);
    response.end(JSON.stringify(result));
  } catch (error) {
    if (!(error instanceof UserError)) process.stderr.write(`Analyse Tabulaire : ${error instanceof Error ? error.stack : String(error)}\n`);
    response.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
  }
});

server.listen(0, '127.0.0.1', () => {
  const address = server.address();
  process.stdout.write(`${JSON.stringify({ ready: true, port: typeof address === 'object' && address ? address.port : 0 })}\n`);
});

const shutdown = () => {
  stopAllJobs();
  stopAllResearch();
  server.close();
  setTimeout(() => process.exit(0), 500).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
