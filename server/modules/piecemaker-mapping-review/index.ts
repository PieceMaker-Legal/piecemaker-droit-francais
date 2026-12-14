import { randomUUID } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

import type Database from 'better-sqlite3';
import express from 'express';
import { z } from 'zod';

import { assertModel, assertProxyOrigin, openSession, probeProxy, sessionEnvironment } from '../../../plugins/piecemaker-tabular-review/src/server/runtime.js';
import type { KnowledgeSnapshot, KnowledgeUpdateInput } from '../../../plugins/piecemaker-dossier/src/types.js';
import type { ReviewPlan, ReviewProvider, ReviewReport, ReviewState } from '../../../shared/piecemaker/mapping-review.js';

import { additions, hash, planReview, reviewVerdicts, system, validatedTerms } from './review.js';

type Provider = ReviewProvider['provider'];
type Dependencies = {
  applicationRoot: string;
  databasePath: string;
  database: Database.Database;
  project(id: string): string | undefined;
  service(): {
    graph(id: string): KnowledgeSnapshot;
    pieces(id: string): Promise<{ pieces: { markdown: string | null; path: string }[] }>;
    scanJob(jobId: string, projectId: string): { job: unknown };
    update(input: KnowledgeUpdateInput): unknown;
  };
  providers(userId: number): Promise<{ provider: Provider; installed: boolean; authenticated: boolean }[]>;
  catalog(provider: Provider, userId: number): Promise<{ DEFAULT: string; OPTIONS: { value: string }[] }>;
  proxyOrigin(): string | null;
  validated(projectPath: string): Promise<boolean>;
  validate(projectPath: string): Promise<unknown>;
};

const providers = z.enum(['claude', 'codex', 'mistral']);
const input = z.object({
  projectId: z.string().min(1), models: z.record(z.string(), z.string()).optional(),
  revision: z.string().optional(), provider: providers.optional(), model: z.string().optional(),
  forms: z.record(z.string(), z.string().trim().max(120)).optional(),
  selected: z.array(z.number().int().positive()).optional(),
}).strict();

class ReviewError extends Error {}

function readVerdicts(output: string, batch: Parameters<typeof reviewVerdicts>[1]) {
  try {
    return reviewVerdicts(output, batch);
  } catch (error) {
    console.error('[mapping-review] Réponse illisible du fournisseur :', error);
    throw new ReviewError('Réponse du fournisseur illisible pour un lot de cibles. Relancez la vérification.');
  }
}

async function choices(deps: Dependencies, user: number, stored: Record<string, string> = {}) {
  const available = (await deps.providers(user)).filter(status => status.installed && status.authenticated);
  const choices = await Promise.all(available.map(async ({ provider }) => {
    const { OPTIONS, DEFAULT } = await deps.catalog(provider, user);
    const model = OPTIONS.find(option => option.value === stored[provider])?.value
      || OPTIONS.find(option => option.value === DEFAULT)?.value || OPTIONS[0]?.value;
    if (!model) throw new ReviewError('Modèle indisponible. Vérifiez les paramètres de PieceMaker.');
    return { provider, model: assertModel(model) };
  }));
  return choices;
}

async function prepare(deps: Dependencies, id: string) {
  const service = deps.service();
  const project = deps.project(id);
  if (!project) throw new ReviewError('Dossier introuvable.');
  if (service.scanJob('', id).job) throw new ReviewError('Attendez la fin de la conversion.');
  const root = await realpath(project);
  const { pieces } = await service.pieces(id);
  const markdowns = new Map(pieces.filter(p => p.markdown).map(p => [p.markdown!, p.path]));
  if (!markdowns.size) throw new ReviewError('Aucune pièce convertie disponible.');
  const require = createRequire(import.meta.url);
  const base = path.join(deps.applicationRoot, 'server/piecemaker/anonymizer');
  const { createSqliteDictionaryLoader } = require(path.join(base, 'sqlite-dictionary.cjs'));
  const { anonymize, resolveContext } = require(path.join(base, 'dictionary.cjs'));
  const loader = createSqliteDictionaryLoader({ databasePath: deps.databasePath });
  try {
    const graph = service.graph(id);
    if (!graph.anonymizationComplete) throw new ReviewError('Terminez d’abord l’anonymisation du dossier.');
    const dict = loader.getForOutbound();
    if (graph.mappings.some(row => !Object.hasOwn(dict.mapping, row.real) || dict.codeProjects.get(row.masked) !== id)) throw new ReviewError('Dictionnaire incomplet. Relancez l’anonymisation.');
    const documents = [];
    for (const [file, piece] of markdowns) {
      const resolved = await realpath(path.resolve(root, file));
      const relative = path.relative(root, resolved);
      if (path.isAbsolute(relative) || relative.split(path.sep)[0] === '..' || !resolved.endsWith('.md')) throw new ReviewError('Pièce convertie hors du dossier.');
      const text = (await readFile(resolved, 'utf8')).normalize('NFKC');
      const context = resolveContext(dict, { projectId: id, text });
      const masked: string = anonymize(text, dict, context);
      if (anonymize(masked, dict, context) !== masked) throw new ReviewError('Une valeur connue subsiste dans le texte masqué.');
      documents.push({ piece, masked });
    }
    if (service.scanJob('', id).job || hash(service.graph(id)) !== hash(graph)) throw new ReviewError('Le dossier a changé. Relancez la vérification.');
    const approved = deps.database.prepare('SELECT fingerprint FROM piecemaker_review_terms WHERE project_id=?').pluck().all(id) as string[];
    return { ...planReview(graph, documents, new Set(approved)), project, graph, documents: documents.length, skipped: pieces.filter(p => !p.markdown).length };
  } finally { loader.close(); }
}

export function createMappingReview(deps: Dependencies) {
  deps.database.exec('CREATE TABLE IF NOT EXISTS piecemaker_review_terms (project_id TEXT NOT NULL, fingerprint TEXT NOT NULL, PRIMARY KEY(project_id, fingerprint), FOREIGN KEY(project_id) REFERENCES projects(project_id) ON DELETE CASCADE)');
  const router = express.Router();
  const reports = new Map<string, ReviewReport>();
  const cache = new Map<string, ReturnType<typeof reviewVerdicts>['decisions']>();
  const running = new Set<string>();
  async function run(prepared: Awaited<ReturnType<typeof prepare>>, { provider, model }: ReviewProvider, scope: string, signal: AbortSignal) {
    const { revision, batches, items, project, documents, skipped } = prepared;
    const origin = deps.proxyOrigin();
    if (!origin) throw new ReviewError('Le proxy d’anonymisation doit être actif.');
    const proxy = assertProxyOrigin(origin);
    await probeProxy(proxy);
    const environment = sessionEnvironment(proxy);
    let calls = 0;
    for (const batch of batches) {
      signal.throwIfAborted();
      const prompt = JSON.stringify(batch);
      const key = hash([scope, provider, model, system, prompt]);
      let decisions = cache.get(key);
      if (!decisions) {
        if (deps.proxyOrigin() !== origin) throw new ReviewError('Le proxy a changé. Relancez la vérification.');
        const session = openSession({ provider, model, system, environment, mode: 'inline', readableDirectory: project, signal });
        try {
          let verdicts = readVerdicts(await session.send(prompt), batch);
          for (let attempt = 0; verdicts.failures.length && attempt < 2; attempt += 1) {
            const pending = new Set(verdicts.failures.map(failure => failure.id));
            const correction = `Ta réponse est incomplète ou incohérente pour les cibles ${[...pending].join(', ')}. Règle : cible nouvelle (champ nouvelle : true) → verdict ajout, ignorer ou incertain ; cible existante (champ nouvelle : false) → verdict ok, incertain, type, fusion ou doublon. Réponds uniquement en JSON, une ligne pour ces cibles, sans omission ni répétition.`;
            const retry = readVerdicts(await session.send(correction), batch);
            verdicts = {
              decisions: [...verdicts.decisions, ...retry.decisions.filter(decision => pending.has(decision.id))],
              failures: retry.failures.filter(failure => pending.has(failure.id)),
            };
          }
          if (verdicts.failures.length) console.error('[mapping-review] Cibles sans verdict valide après réessais (laissées incertaines) :', verdicts.failures);
          decisions = verdicts.decisions;
          calls++;
          if (cache.size >= 500) cache.delete(cache.keys().next().value!);
          cache.set(key, decisions);
        } finally { session.close(); }
      }
      for (const decision of decisions) {
        const item = items.find(row => row.id === decision.id)!;
        item.verdict = decision.verdict;
        if (!item.nodeId) item.kind = decision.kind;
      }
    }
    const report = { revision, provider, model, items, documents, skipped, calls, cached: batches.length - calls };
    if (reports.size >= 20) reports.delete(reports.keys().next().value!);
    reports.set(scope, report);
    states.set(scope, { status: 'done', message: 'Rapport disponible dans le mapping. Validation requise.' });
    return report;
  }

  const states = new Map<string, ReviewState>();
  const preferences = new Map<number, Record<string, string>>();
  const queued = new Set<string>();
  const idle: ReviewState = { status: 'idle', message: '' };
  const errorMessage = (error: unknown) => error instanceof ReviewError ? error.message : 'Revue interrompue. Vérifiez les pièces, le proxy et le fournisseur. Aucune validation automatique.';
  const scopeOf = (user: number, id: string) => JSON.stringify([user, id]);
  const remember = (id: string, report?: ReviewReport) => {
    const terms = validatedTerms(deps.service().graph(id), report?.items);
    deps.database.prepare('INSERT OR IGNORE INTO piecemaker_review_terms(project_id, fingerprint) SELECT ?, value FROM json_each(?)').run(id, JSON.stringify(terms));
    for (const [scope] of states) {
      if (JSON.parse(scope)[1] === id) {
        states.delete(scope);
        reports.delete(scope);
      }
    }
  };

  async function restore(id: string) {
    const project = deps.project(id);
    if (!project || deps.database.prepare('SELECT 1 FROM piecemaker_review_terms WHERE project_id=? LIMIT 1').get(id)) return;
    if (await deps.validated(project)) remember(id);
  }

  function finish(id: string, user: number) {
    const scope = scopeOf(user, id);
    running.delete(scope);
    if (queued.delete(scope)) void schedule(id, user);
  }

  async function schedule(id: string, user: number, converted = false): Promise<ReviewState> {
    const scope = scopeOf(user, id);
    if (running.has(scope)) {
      if (converted) queued.add(scope);
      return states.get(scope) ?? { status: 'running', message: 'Revue déjà en cours.' };
    }
    running.add(scope);
    states.set(scope, { status: 'running', message: 'Vérification du mapping en cours.' });
    try {
      if (!converted) await restore(id);
      const prepared = await prepare(deps, id);
      if (reports.get(scope)?.revision === prepared.revision) {
        states.set(scope, { status: 'done', message: 'Rapport disponible dans le mapping. Validation requise.' });
      } else if (!prepared.items.length) {
        states.set(scope, { status: 'empty', message: 'Aucun nouveau terme à vérifier.' });
      } else {
        const available = await choices(deps, user, preferences.get(user));
        if (!available.length) throw new ReviewError('Connectez un fournisseur dans les paramètres de PieceMaker.');
        if (available.length > 1 && prepared.batches.length) {
          states.set(scope, { status: 'choice', requestId: randomUUID(), message: 'Choisissez le fournisseur dans le mapping pour démarrer la revue.' });
        } else {
          await run(prepared, available[0], scope, new AbortController().signal);
        }
      }
    } catch (error) {
      states.set(scope, { status: 'error', message: errorMessage(error) });
    } finally { finish(id, user); }
    return states.get(scope) ?? idle;
  }

  const userOf = (request: express.Request) => Number((request as express.Request & { user?: { id?: number } }).user?.id);
  router.get('/status', (request, response) => {
    const user = userOf(request);
    if (!Number.isSafeInteger(user) || user <= 0) return response.sendStatus(401);
    const id = String(request.query.projectId || '');
    if (typeof request.query.models === 'string') {
      try { preferences.set(user, z.record(providers, z.string().max(120)).parse(JSON.parse(request.query.models))); }
      catch { return response.sendStatus(400); }
    }
    return response.json(states.get(scopeOf(user, id)) ?? idle);
  });

  router.post('/:action', async (request, response) => {
    const user = userOf(request);
    if (!Number.isSafeInteger(user) || user <= 0) return response.status(401).json({ error: 'Connexion requise.' });
    const parsed = input.safeParse(request.body);
    if (!parsed.success) return response.status(400).json({ error: 'Demande de revue invalide.' });
    const { projectId, provider, model, selected, models } = parsed.data;
    const scope = scopeOf(user, projectId);
    const action = request.params.action;
    if (running.has(scope)) return response.status(409).json({ error: 'Une revue est déjà en cours.' });
    running.add(scope);
    const controller = new AbortController();
    response.once('close', () => { if (!response.writableEnded) controller.abort(); });
    try {
      if (action === 'plan') await restore(projectId);
      const prepared = await prepare(deps, projectId);
      const { revision, batches, items, project, graph, documents, skipped } = prepared;
      const previous = reports.get(scope);
      if (action === 'plan') {
        if (models) preferences.set(user, models);
        const plan: ReviewPlan = {
          revision, documents, skipped, calls: batches.length, terms: items.length, providers: await choices(deps, user, models),
          tokens: Math.ceil(batches.reduce((sum, batch) => sum + system.length + JSON.stringify(batch).length, 0) / 3),
          report: previous?.revision === revision ? previous : undefined,
        };
        return response.json(plan);
      }
      if (revision !== parsed.data.revision) throw new ReviewError('Le dossier a changé. Relancez la vérification.');
      if (action === 'validate') {
        if (!previous || previous.revision !== revision || previous.provider !== provider || previous.model !== model || !selected) {
          throw new ReviewError('Ce rapport est périmé. Relancez la vérification.');
        }
        const operations = additions(graph, previous.items, selected, parsed.data.forms);
        if (operations.length) deps.service().update({ projectId, operations });
        const accepted = deps.service().graph(projectId);
        const saved = await deps.validate(project).catch(() => { throw new ReviewError('Rouvrez le mapping pour terminer sa validation.'); });
        if (hash(accepted) !== hash(deps.service().graph(projectId))) throw new ReviewError('Le dossier a changé pendant la validation.');
        remember(projectId, previous);
        return response.json(saved);
      }
      if (action !== 'run' || !provider || !model || !(await choices(deps, user, { [provider]: model })).some(p => p.provider === provider && p.model === model)) {
        throw new ReviewError('Fournisseur ou modèle indisponible. Vérifiez vos paramètres.');
      }
      states.set(scope, { status: 'running', message: 'Vérification du mapping en cours.' });
      return response.json(await run(prepared, { provider, model }, scope, controller.signal));
    } catch (error) {
      console.error('[mapping-review] Échec de la revue :', error);
      if (action === 'run') states.set(scope, { status: 'error', message: errorMessage(error) });
      return response.status(400).json({ error: errorMessage(error) });
    } finally { finish(projectId, user); }
  });

  return { router, remember, restore, schedule };
}
