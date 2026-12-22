import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import Database from 'better-sqlite3';
import express from 'express';

import { KnowledgeStore } from '../../../../plugins/piecemaker-dossier/src/knowledge.js';
import type { ReviewPlan, ReviewReport } from '../../../../shared/piecemaker/mapping-review.js';
import { additions, parseVerdicts, planReview } from '../review.js';

const { writeInstitutionalTerms } = createRequire(import.meta.url)('../../../piecemaker/vendor/piecemaker-plugin/scripts/lib/institutional-terms.cjs') as {
  writeInstitutionalTerms(terms: string[]): unknown;
};

test('la revue refuse un identifiant inventé, une réponse partielle et une addition sans candidat', () => {
  const batch = { targets: [{ id: 1, nouvelle: false, kind: 'company' as const }], excerpts: ['T1'] };
  for (const avis of [[], [{ id: 5, verdict: 'ok', kind: 'company' }], [{ id: 1, verdict: 'ajout', kind: 'person' }]]) {
    assert.throws(() => parseVerdicts(JSON.stringify({ avis }), batch));
  }
  const plan = planReview({ projectId: 'exemple', nodes: [], mappings: [], links: [], citations: [], exclusions: ['ZETABIO'] },
    [{ piece: 'piece.md', masked: 'ZETABIO écrit à contact@example.invalid et à Jean Dupont. Exemple GmbH confirme.' }]);
  assert.equal(plan.items.length, 3);
  assert.equal(plan.items.find(item => item.label === 'Exemple GmbH')?.kind, 'company');
  assert.doesNotMatch(JSON.stringify(plan.batches), /contact|Dupont|ZETABIO|GmbH/);
});

test('la revue ne propose pas un terme institutionnel et ne l’envoie pas au fournisseur', t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-revue-institution-'));
  const original = process.env.PIECEMAKER_HOME;
  process.env.PIECEMAKER_HOME = home;
  t.after(() => {
    if (original === undefined) delete process.env.PIECEMAKER_HOME;
    else process.env.PIECEMAKER_HOME = original;
    fs.rmSync(home, { force: true, recursive: true });
  });
  const graph = { projectId: 'exemple', nodes: [], mappings: [], links: [], citations: [], exclusions: [] };
  const documents = [{ piece: 'piece.md', masked: 'Autorité Exemple GmbH répond à Jean Dupont.' }];
  const labels = () => planReview(graph, documents).items.map(item => item.label);
  assert.ok(labels().some(label => label.includes('Exemple GmbH')));
  writeInstitutionalTerms(['Exemple GmbH']);
  assert.ok(!labels().some(label => label.includes('Exemple GmbH')));
  assert.ok(labels().includes('Jean Dupont'));
  assert.doesNotMatch(JSON.stringify(planReview(graph, documents).batches), /GmbH|Dupont/);
});

test('la revue réessaie un lot après une réponse incohérente du fournisseur, puis laisse les cibles litigieuses incertaines', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-revue-reessai-'));
  const original = process.env;
  process.env = { ...original, HOME: root, USERPROFILE: root, SERVER_PORT: '3003', PIECEMAKER_HOME: path.join(root, '.piecemaker') };
  const certs = path.join(root, '.piecemaker', 'certs');
  fs.mkdirSync(certs, { recursive: true });
  for (const name of ['piecemaker-ca.crt', 'piecemaker-trust-bundle.pem']) fs.writeFileSync(path.join(certs, name), '');
  const file = path.join(root, 'piece.md');
  const source = 'Jean Dupont signe. Courriel contact@example.invalid';
  fs.writeFileSync(file, source);
  const databasePath = path.join(root, 'auth.db');
  const db = new Database(databasePath);
  t.after(() => { db.close(); process.env = original; fs.rmSync(root, { force: true, recursive: true }); });
  db.exec('CREATE TABLE projects(project_id TEXT PRIMARY KEY, project_path TEXT UNIQUE)');
  db.prepare('INSERT INTO projects VALUES (?,?)').run('exemple', root);
  const store = new KnowledgeStore(db);
  store.update({ projectId: 'exemple', operations: [
    { op: 'upsertNode', node: { id: 'entity:PERS_01', label: 'Jean Dupont', kind: 'person' } },
    { op: 'upsertMapping', mapping: { nodeId: 'entity:PERS_01', masked: 'PERS_01', real: 'Jean Dupont' } },
  ] });
  store.markAnonymizationComplete('exemple');
  const app = express();
  const server = app.listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const origin = 'http://127.0.0.1:' + address.port;
  const { createMappingReview } = await import('../index.js');
  const service = {
    graph: store.snapshot.bind(store), update: store.update.bind(store), scanJob: () => ({ job: null }),
    pieces: async () => ({ pieces: [{ path: 'piece.pdf', markdown: 'piece.md' }] }),
  };
  app.use(express.json(), (req, _res, next) => { Object.assign(req, { user: { id: 1 } }); next(); });
  const review = createMappingReview({
    database: db, service: () => service, applicationRoot: path.resolve(import.meta.dirname, '../../../..'), databasePath,
    providers: async () => [{ provider: 'mistral', installed: true, authenticated: true }],
    catalog: async () => ({ DEFAULT: 'petit', OPTIONS: [{ value: 'petit' }] }),
    proxyOrigin: () => origin, project: () => root, validated: async () => false, validate: async () => ({}),
  });
  app.use(review.router);
  const localFetch = globalThis.fetch;
  const bridge = 'http://127.0.0.1:3003/api/piecemaker/local/mistral-sdk';
  let tabular = 0;
  let failAlways = false;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    if (url === bridge + '/delegation') return Response.json({ origin: bridge + '/tabular', token: 'a'.repeat(64) });
    assert.equal(url, bridge + '/tabular');
    tabular++;
    const { messages } = JSON.parse(String(init.body));
    const { targets } = JSON.parse(messages[0].content);
    if (tabular === 2) assert.match(String(messages.at(-1).content), /cibles 2/);
    const avis = targets.map((target: { id: number; kind: string; nouvelle: boolean }) =>
      ({ id: target.id, kind: target.kind, verdict: target.nouvelle ? (failAlways || tabular === 1 ? 'fusion' : 'ajout') : 'ok' }));
    return Response.json({ response: JSON.stringify({ avis }) });
  });
  const post = (action: string, body: object) => localFetch(origin + '/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'exemple', ...body }),
  });
  const plan = await (await post('plan', {})).json() as ReviewPlan;
  const report = await (await post('run', { provider: 'mistral', model: 'petit', revision: plan.revision })).json() as ReviewReport;
  assert.equal(report.calls, 1);
  assert.equal(tabular, 2);
  assert.equal(report.items.find(item => item.label === 'contact@example.invalid')?.verdict, 'ajout');
  fs.appendFileSync(file, ' Autre courriel nouveau@example.invalid');
  failAlways = true;
  const next = await (await post('plan', {})).json() as ReviewPlan;
  const absorbed = await post('run', { provider: 'mistral', model: 'petit', revision: next.revision });
  assert.equal(absorbed.status, 200);
  const final = await absorbed.json() as ReviewReport;
  assert.equal(final.items.find(item => item.label === 'nouveau@example.invalid')?.verdict, 'incertain');
  assert.equal(final.items.find(item => item.label === 'contact@example.invalid')?.verdict, 'incertain');
  assert.equal(tabular, 5);
});

test('la session PieceMaker masque les candidats, réutilise le rapport et ne modifie SQLite qu’après validation', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-revue-'));
  const original = process.env;
  process.env = { ...original, HOME: root, USERPROFILE: root, SERVER_PORT: '3003', PIECEMAKER_HOME: path.join(root, '.piecemaker') };
  const certs = path.join(root, '.piecemaker', 'certs');
  fs.mkdirSync(certs, { recursive: true });
  for (const name of ['piecemaker-ca.crt', 'piecemaker-trust-bundle.pem']) fs.writeFileSync(path.join(certs, name), '');
  const file = path.join(root, 'piece.md');
  const source = 'Jean Dupont signe. Courriel contact@example.invalid';
  fs.writeFileSync(file, source);
  const databasePath = path.join(root, 'auth.db');
  const db = new Database(databasePath);
  t.after(() => { db.close(); process.env = original; fs.rmSync(root, { force: true, recursive: true }); });
  db.exec('CREATE TABLE projects(project_id TEXT PRIMARY KEY, project_path TEXT UNIQUE)');
  db.prepare('INSERT INTO projects VALUES (?,?)').run('exemple', root);
  const store = new KnowledgeStore(db);
  store.update({ projectId: 'exemple', operations: [
    { op: 'upsertNode', node: { id: 'entity:PERS_01', label: 'Jean Dupont', kind: 'person' } },
    { op: 'upsertMapping', mapping: { nodeId: 'entity:PERS_01', masked: 'PERS_01', real: 'Jean Dupont' } },
  ] });
  store.markAnonymizationComplete('exemple');
  const app = express();
  const server = app.listen(0, '127.0.0.1');
  t.after(() => { server.close(); });
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const origin = 'http://127.0.0.1:' + address.port;
  const { createMappingReview } = await import('../index.js');
  const service = {
    graph: store.snapshot.bind(store), update: store.update.bind(store), scanJob: () => ({ job: null }),
    pieces: async () => ({ pieces: [{ path: 'piece.pdf', markdown: 'piece.md' }] }),
  };
  const validate = t.mock.fn(async () => ({ mappingValide: '2026-01-01' }));
  app.use(express.json(), (req, _res, next) => { Object.assign(req, { user: { id: 1 } }); next(); });
  let second = false;
  let legacy = false;
  const review = createMappingReview({
    database: db,
    service: () => service, applicationRoot: path.resolve(import.meta.dirname, '../../../..'), databasePath,
    providers: async () => [{ provider: 'mistral', authenticated: true, installed: true }, { provider: 'codex', authenticated: second, installed: true }],
    catalog: async () => ({ DEFAULT: 'petit', OPTIONS: [{ value: 'petit' }, { value: 'choisi' }] }),
    proxyOrigin: () => origin, project: () => root, validated: async () => legacy, validate,
  });
  app.use(review.router);
  const localFetch = globalThis.fetch;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    const bridge = 'http://127.0.0.1:3003/api/piecemaker/local/mistral-sdk';
    if (url === bridge + '/delegation') return Response.json({ origin: bridge + '/tabular', token: 'a'.repeat(64) });
    assert.equal(url, bridge + '/tabular');
    calls++;
    const { model, messages, mode } = JSON.parse(String(init.body));
    assert.equal(mode, 'inline');
    assert.equal(model, 'choisi');
    assert.doesNotMatch(messages[0].content, /Dupont|contact|piece\.pdf/);
    const { targets } = JSON.parse(messages[0].content);
    return Response.json({ response: JSON.stringify({ avis: targets.map((target: { id: number; kind: string; nouvelle: boolean }) =>
      ({ id: target.id, kind: target.kind, verdict: target.nouvelle ? 'ajout' : 'ok' })) }) });
  });
  const post = (action: string, body: object) => localFetch(origin + '/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'exemple', ...body }),
  });
  const plan = await (await post('plan', { models: { mistral: 'choisi' } })).json() as ReviewPlan;
  assert.deepEqual(plan.providers, [{ provider: 'mistral', model: 'choisi' }]);
  const request = { ...plan.providers[0], revision: plan.revision };
  assert.equal((await post('run', { ...request, provider: 'codex' })).status, 400);
  const report = await (await post('run', request)).json() as ReviewReport;
  assert.equal(report.calls, 1, JSON.stringify(report));
  assert.equal((await post('run', request)).status, 200);
  assert.equal(calls, 1);
  const selected = report.items.filter(item => item.verdict === 'ajout').map(item => item.id);
  assert.equal(selected.length, 1);
  assert.equal(store.snapshot('exemple').mappings.length, 1);
  assert.equal((await post('validate', { ...request, selected: [999] })).status, 400);
  fs.appendFileSync(file, ' Texte ajouté.');
  assert.equal((await post('validate', { ...request, selected })).status, 400);
  assert.equal(validate.mock.callCount(), 0);
  fs.writeFileSync(file, source);
  assert.equal((await post('validate', { ...request, selected })).status, 200);
  assert.equal(validate.mock.callCount(), 1);
  assert.equal(store.snapshot('exemple').mappings.find(m => m.real === 'contact@example.invalid')?.masked, 'EMAIL_01');
  assert.equal((await post('validate', { ...request, selected })).status, 400);
  assert.equal((await review.schedule('exemple', 1, true)).status, 'empty');
  assert.equal(calls, 1);
  fs.appendFileSync(file, ' Autre courriel nouveau@example.invalid');
  second = true;
  assert.equal((await review.schedule('exemple', 1, true)).status, 'choice');
  assert.equal(calls, 1);
  second = false;
  assert.equal((await review.schedule('exemple', 1, true)).status, 'done');
  const next = await (await post('plan', {})).json() as ReviewPlan;
  assert.deepEqual(next.report?.items.map(item => item.label), ['nouveau@example.invalid']);
  assert.equal(calls, 2);
  assert.equal((await review.schedule('exemple', 1)).status, 'done');
  assert.equal(calls, 2);
  db.exec('DELETE FROM piecemaker_review_terms');
  legacy = true;
  fs.writeFileSync(file, source);
  assert.equal((await review.schedule('exemple', 1)).status, 'empty');
  assert.equal(calls, 2);
  const company = { id: 8, label: 'Société Exemple', kind: 'company' as const, verdict: 'ajout' as const };
  store.update({ projectId: 'exemple', operations: additions(store.snapshot('exemple'), [company], [8], { 'new:8': 'GmbH' }) });
  const added = store.snapshot('exemple').nodes.find(node => node.kind === 'company')!;
  assert.equal(added.data.legalForm, 'GmbH');
  store.update({ projectId: 'exemple', operations: additions(store.snapshot('exemple'), [], [], { [added.id]: 'LLC' }) });
  const updated = store.snapshot('exemple').nodes.find(node => node.id === added.id)!;
  assert.equal(updated.data.legalForm, 'LLC');
  assert.equal(updated.data.code, added.data.code);
});
