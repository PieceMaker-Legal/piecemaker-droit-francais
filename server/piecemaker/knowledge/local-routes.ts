import express from 'express';

import { CONVERSION_RUNNING, RENAME_RUNNING } from './service.js';
import type { createKnowledgeService } from './service.js';

type KnowledgeService = ReturnType<typeof createKnowledgeService>;

type SqlExecutor = {
  execute(input: { requete: string; cwd?: string }): Promise<string>;
};

type ProjectPathLookup = {
  getProjectPath(projectPath: string): { project_id: string; project_path: string } | null;
};

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

const LOOPBACK_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '[::1]']);
const PROXY_HEADERS = ['forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto', 'x-piecemaker-remote'];

function hostname(host: string | undefined): string {
  try {
    return new URL(`http://${host || ''}`).hostname;
  } catch {
    return '';
  }
}

export function isLoopback(request: express.Request): boolean {
  if (!LOOPBACK_ADDRESSES.has(request.socket.remoteAddress || '')) return false;
  if (!LOOPBACK_HOSTNAMES.has(hostname(request.headers.host))) return false;
  return !Object.keys(request.headers).some((name) => PROXY_HEADERS.includes(name) || name.startsWith('tailscale-'));
}

export const parseLocalJson = express.json({
  limit: '64mb',
  type: request => isLoopback(request as express.Request) && /^application\/(?:[^;\s]+\+)?json(?:\s*;|$)/i.test(request.headers['content-type'] ?? ''),
});

function statusFor(error: unknown): number {
  if (error instanceof TypeError) return 400;
  if (error instanceof Error && error.message === 'Project not found.') return 404;
  if (error instanceof Error && (error.message === CONVERSION_RUNNING || error.message === RENAME_RUNNING)) return 409;
  return 500;
}

export function createKnowledgeLocalRouter(
  getService: () => KnowledgeService,
  projects: ProjectPathLookup,
  getSqlTool: () => SqlExecutor,
) {
  const router = express.Router();

  router.use((request, response, next) => {
    if (!isLoopback(request)) {
      response.status(403).json({ error: 'Local scan is restricted to loopback callers.' });
      return;
    }
    next();
  });

  const resolveProjectId = (body: unknown): string => {
    const source = (body ?? {}) as { projectId?: unknown; folder?: unknown };
    if (typeof source.projectId === 'string' && source.projectId.trim()) return source.projectId.trim();
    if (typeof source.folder !== 'string' || !source.folder.trim()) {
      throw new TypeError('folder or projectId is required.');
    }
    const project = projects.getProjectPath(source.folder.trim());
    if (!project) throw new Error('Project not found.');
    return project.project_id;
  };

  const respond = (operation: () => unknown | Promise<unknown>, response: express.Response) => {
    Promise.resolve().then(operation).then((result) => response.json(result)).catch((error: unknown) => {
      response.status(statusFor(error)).json({ error: error instanceof Error ? error.message : 'Local scan failed.' });
    });
  };

  router.post('/scan', (request, response) => respond(() => {
    const id = resolveProjectId(request.body);
    return { projectId: id, ...getService().scan(id, request.body?.files, request.body?.ocrMissing) };
  }, response));

  router.post('/rename', (request, response) => respond(async () => {
    const id = resolveProjectId(request.body);
    return { projectId: id, ...(await getService().rename(id, request.body?.path, request.body?.name, request.body?.directory)) };
  }, response));

  router.post('/sql', async (request, response) => {
    const requete = request.body?.requete;
    const cwd = request.body?.cwd;
    if (typeof requete !== 'string' || !requete.trim()) {
      response.status(400).json({ erreur: 'query is required.' });
      return;
    }
    try {
      const resultat = await getSqlTool().execute({ requete, ...(typeof cwd === 'string' && cwd ? { cwd } : {}) });
      response.json({ resultat });
    } catch (error) {
      response.status(400).json({ erreur: error instanceof Error ? error.message : 'The query failed.' });
    }
  });

  router.get('/scan/job', (request, response) => respond(() => {
    const id = typeof request.query.projectId === 'string' && request.query.projectId.trim()
      ? request.query.projectId.trim()
      : resolveProjectId({ folder: request.query.folder });
    return { projectId: id, ...getService().scanJob(request.query.id, id) };
  }, response));

  router.get('/pieces', (request, response) => respond(() => getService().pieces(resolveProjectId({ folder: request.query.folder })), response));

  router.post('/scan/cancel', (request, response) => respond(() => {
    const id = resolveProjectId(request.body);
    return { projectId: id, ...getService().cancelScan(request.body?.id, id) };
  }, response));

  return router;
}
