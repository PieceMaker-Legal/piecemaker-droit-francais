import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { Readable } from 'node:stream';
import test from 'node:test';

import express from 'express';

import { createKnowledgeLocalRouter, parseLocalJson } from '../local-routes.js';
import { CONVERSION_RUNNING } from '../service.js';
import type { createKnowledgeService } from '../service.js';

type Calls = {
  scan: Array<{ projectId: string; files: unknown }>;
  scanJob: Array<{ id: unknown; projectId: string }>;
  cancelScan: Array<{ id: unknown; projectId: string }>;
  rename: unknown[][];
  sql: Array<{ requete: string; cwd?: string }>;
};

function harness() {
  const calls: Calls = { scan: [], scanJob: [], cancelScan: [], rename: [], sql: [] };
  const service = {
    scan(projectId: string, files: unknown) {
      calls.scan.push({ projectId, files });
      return { job: { id: 'job-1', state: 'running' } };
    },
    scanJob(id: unknown, projectId: string) {
      calls.scanJob.push({ id, projectId });
      return { job: { id, state: 'done', result: { documents: 2 } } };
    },
    async pieces(projectId: string) {
      return { pieces: [{ path: `${projectId}/01.pdf`, status: 'pending', markdown: null, conversionFailure: null }] };
    },
    cancelScan(id: unknown, projectId: string) {
      calls.cancelScan.push({ id, projectId });
      return { cancelled: true };
    },
    async rename(projectId: string, piecePath: unknown, name: unknown, directory?: unknown) {
      calls.rename.push([projectId, piecePath, name, directory]);
      if (piecePath === 'Old/Note.pdf') {
        throw Object.assign(new TypeError('Pièce introuvable dans le dossier : Old/Note.pdf'), {
          alternatives: ['A/Note.pdf', 'B/Note.pdf'],
        });
      }
      if (name === 'occupé') throw new Error(CONVERSION_RUNNING);
      if (name === 'invalide') throw new TypeError('Le nom doit commencer par une date.');
      return { previous: piecePath, current: `${name}.pdf`, markdown: `Fichiers convertis PieceMaker/${name}.md` };
    },
  } as unknown as ReturnType<typeof createKnowledgeService>;
  const projects = {
    getProjectPath(projectPath: string) {
      if (projectPath !== '/dossiers/alpha') return null;
      return { project_id: 'project-alpha', project_path: projectPath };
    },
  };
  const sqlTool = {
    async execute(input: { requete: string; cwd?: string }) {
      calls.sql.push(input);
      if (input.requete === 'erreur') throw new Error('aucun dossier');
      return 'label\nPERSONNE_1';
    },
  };
  const app = express();
  const router = express.Router();
  router.use(parseLocalJson);
  router.post('/probe', (request, response) => response.json(request.read()?.toString()));
  router.use(createKnowledgeLocalRouter(() => service, projects, () => sqlTool));
  app.use('/api/piecemaker/local', router);
  return { app, calls, router };
}

async function withServer(app: express.Express, run: (base: string) => Promise<void>) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Adresse HTTP indisponible.');
    await run(`http://127.0.0.1:${address.port}/api/piecemaker/local`);
  } finally {
    server.close();
  }
}

test('POST /scan résout le dossier en projet et délègue au service partagé', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: '/dossiers/alpha', files: ['Pieces/01.pdf'] }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      projectId: 'project-alpha',
      job: { id: 'job-1', state: 'running' },
    });
    assert.deepEqual(calls.scan, [{ projectId: 'project-alpha', files: ['Pieces/01.pdf'] }]);
  });
});

test('GET /scan/job renvoie le travail du projet résolu', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/scan/job?folder=${encodeURIComponent('/dossiers/alpha')}&id=job-1`);
    assert.equal(response.status, 200);
    assert.deepEqual(calls.scanJob, [{ id: 'job-1', projectId: 'project-alpha' }]);
  });
});

test('POST /scan/cancel annule le travail du projet résolu', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/scan/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: '/dossiers/alpha', id: 'job-1' }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(calls.cancelScan, [{ id: 'job-1', projectId: 'project-alpha' }]);
  });
});

test('un dossier inconnu répond 404 et un dossier manquant 400', async () => {
  const { app } = harness();
  await withServer(app, async (base) => {
    const unknown = await fetch(`${base}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: '/dossiers/inconnu' }),
    });
    assert.equal(unknown.status, 404);

    const missing = await fetch(`${base}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(missing.status, 400);
  });
});

test('un appelant hors boucle locale est refusé', async () => {
  const { app, calls } = harness();
  const guarded = express();
  guarded.use((request, _response, next) => {
    Object.defineProperty(request.socket, 'remoteAddress', { value: '203.0.113.7', configurable: true });
    next();
  });
  guarded.use(app);
  await withServer(guarded as unknown as express.Express, async (base) => {
    const response = await fetch(`${base}/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: '/dossiers/alpha' }),
    });
    assert.equal(response.status, 403);
    assert.deepEqual(calls.scan, []);
  });
});

test('POST /rename renomme la pièce du dossier résolu', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/rename`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: '/dossiers/alpha', path: 'jugement.pdf', name: '2024-01-09_Jugement' }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      projectId: 'project-alpha',
      previous: 'jugement.pdf',
      current: '2024-01-09_Jugement.pdf',
      markdown: 'Fichiers convertis PieceMaker/2024-01-09_Jugement.md',
    });
    assert.deepEqual(calls.rename, [['project-alpha', 'jugement.pdf', '2024-01-09_Jugement', undefined]]);
  });
});

test('POST /rename distingue un nom refusé (400) d’une conversion en cours (409)', async () => {
  const { app } = harness();
  await withServer(app, async (base) => {
    const post = (name: string) => fetch(`${base}/rename`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: '/dossiers/alpha', path: 'jugement.pdf', name }),
    });
    assert.equal((await post('invalide')).status, 400);
    assert.equal((await post('occupé')).status, 409);
  });
});

function post(url: string, body: object, remoteAddress = '127.0.0.1', type = 'application/json') {
  const json = JSON.stringify(body);
  const request = Object.assign(Readable.from([Buffer.from(json)]), {
    method: 'POST', url, socket: { remoteAddress },
    headers: { host: 'localhost', 'content-type': type, 'content-length': String(Buffer.byteLength(json)) },
  }) as unknown as express.Request;
  const { router } = harness();
  return new Promise((resolve, reject) => {
    const response = { status() { return this; }, json: resolve } as unknown as express.Response;
    router(request, response, error => error ? reject(error) : reject(new Error('Route introuvable.')));
  });
}

test('POST /rename traduit uniquement sur demande et indique les chemins possibles', async () => {
  const body = { folder: '/dossiers/alpha', path: 'Old/Note.pdf', directory: 'Plan' };
  assert.deepEqual(await post('/rename', body), { error: 'Pièce introuvable dans le dossier : Old/Note.pdf' });
  assert.deepEqual(await post('/rename', { ...body, language: 'en' }), {
    error: 'File not found: Old/Note.pdf. Use a path relative to the case folder.\nFiles with the same name:\nA/Note.pdf\nB/Note.pdf',
  });
});

test('lit le JSON local avant la route SQL', async () => {
  assert.deepEqual(await post('/sql', { requete: 'SELECT 1' }), { resultat: 'label\nPERSONNE_1' });
});

test('ne lit ni le JSON distant ni les fichiers locaux', async () => {
  const payload = { query: 'SELECT 1' };
  assert.equal(await post('/probe', payload, '192.0.2.1'), JSON.stringify(payload));
  for (const type of ['application/octet-stream', 'multipart/form-data']) {
    assert.equal(await post('/probe', payload, '127.0.0.1', type), JSON.stringify(payload));
  }
});

test('utilise le nom public du paramètre SQL dans les erreurs', async () => {
  assert.deepEqual(await post('/sql', {}), { erreur: 'query is required.' });
});

test('POST /sql transmet la requête et le dossier courant à l’outil', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requete: 'SELECT label FROM piecemaker_nodes', cwd: '/dossiers/alpha' }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { resultat: 'label\nPERSONNE_1' });
    assert.deepEqual(calls.sql, [{ requete: 'SELECT label FROM piecemaker_nodes', cwd: '/dossiers/alpha' }]);
  });
});

test('POST /sql renvoie l’erreur de l’outil (400) et refuse une requête absente (400)', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const post = (body: unknown) => fetch(`${base}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const failed = await post({ requete: 'erreur' });
    assert.equal(failed.status, 400);
    assert.deepEqual(await failed.json(), { erreur: 'aucun dossier' });
    const missing = await post({ cwd: '/dossiers/alpha' });
    assert.equal(missing.status, 400);
    assert.equal(calls.sql.length, 1);
  });
});

test('POST /sql est refusé hors boucle locale', async () => {
  const { app, calls } = harness();
  const guarded = express();
  guarded.use((request, _response, next) => {
    Object.defineProperty(request.socket, 'remoteAddress', { value: '203.0.113.7', configurable: true });
    next();
  });
  guarded.use(app);
  await withServer(guarded as unknown as express.Express, async (base) => {
    const response = await fetch(`${base}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requete: 'SELECT 1' }),
    });
    assert.equal(response.status, 403);
    assert.deepEqual(calls.sql, []);
  });
});

function postRaw(base: string, headers: Record<string, string>): Promise<number> {
  const url = new URL(`${base}/sql`);
  return new Promise((resolve, reject) => {
    const request = http.request({ hostname: url.hostname, port: url.port, path: url.pathname, method: 'POST', headers: { 'Content-Type': 'application/json', ...headers } }, (response) => {
      response.resume();
      resolve(response.statusCode || 0);
    });
    request.on('error', reject);
    request.end(JSON.stringify({ requete: 'SELECT 1' }));
  });
}

test('POST /sql est refusé quand la requête loopback vient d’un proxy ou d’un hôte distant', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    assert.equal(await postRaw(base, { 'X-Forwarded-For': '100.64.0.2' }), 403);
    assert.equal(await postRaw(base, { 'Tailscale-User-Login': 'jean.dupont@example.com' }), 403);
    assert.equal(await postRaw(base, { 'X-PieceMaker-Remote': '1' }), 403);
    assert.equal(await postRaw(base, { Forwarded: 'for=100.64.0.2' }), 403);
    assert.equal(await postRaw(base, { Host: 'machine.exemple.ts.net' }), 403);
    assert.deepEqual(calls.sql, []);
    assert.equal(await postRaw(base, { Host: `localhost:${new URL(base).port}` }), 200);
    assert.equal(calls.sql.length, 1);
  });
});

test('GET /pieces renvoie les pièces du dossier et leur état de conversion', async () => {
  const { app } = harness();
  await withServer(app, async (base) => {
    const response = await fetch(`${base}/pieces?folder=${encodeURIComponent('/dossiers/alpha')}`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { pieces: [{ path: 'project-alpha/01.pdf', status: 'pending', markdown: null, conversionFailure: null }] });
  });
});

test('une page web étrangère au poste est refusée, l’interface locale est acceptée', async () => {
  const { app, calls } = harness();
  await withServer(app, async (base) => {
    const sql = (origin: string) => fetch(`${base}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ requete: 'SELECT 1' }),
    });
    for (const origin of ['https://exemple.test', 'http://localhost.exemple.test', 'null']) {
      assert.equal((await sql(origin)).status, 403);
    }
    assert.equal(calls.sql.length, 0);
    assert.equal((await sql('http://localhost:5173')).status, 200);
  });
});
