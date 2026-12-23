import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import { formatRecap, wakeDisplay } from '../prompt.js';
import { createOrchestratorService } from '../service.js';
import { THREAD_STATES, type Deliverable, type OrchestratorDependencies, type PermissionRequest, type TurnOptions, type TurnResult, type WakeEvent } from '../types.js';

const flush = () => new Promise<void>(resolve => setImmediate(resolve));
const success = { started: true, error: null };
function fixture(ctx: TestContext, overrides: Partial<OrchestratorDependencies> = {}) {
  ctx.mock.timers.enable({ apis: ['setInterval'] });
  const root = mkdtempSync(path.join(os.tmpdir(), 'pm-orchestrateur-'));
  let time = new Date(2026, 0, 5, 12, 0).getTime();
  const requests = new Map<string, PermissionRequest[]>();
  const aborted = new Set<string>();
  const processing = new Set<string>();
  const notices: string[] = [];
  const sessions: string[] = [];
  const turns: { session: string; content: string; options: TurnOptions; end: (result?: TurnResult) => void }[] = [];
  const deps: OrchestratorDependencies = {
    now: () => new Date(time), providers: async () => [
      { provider: 'codex', authenticated: true, installed: true }, { provider: 'claude', authenticated: true, installed: true },
    ],
    openSession: (_p, _root, title) => { sessions.push(title); return 'session-' + sessions.length; },
    runTurn: (session, _user, content, options) => new Promise(resolve => {
      processing.add(session);
      aborted.delete(session);
      turns.push({ session, content, options, end(result = success) { processing.delete(session); resolve(result); } });
    }),
    previousPostIds: async () => new Set(), chatChanged() {}, changeChatProvider() {}, contextRatio: async () => null,
    sessionModel: () => null,
    modelCatalog: async () => ({ DEFAULT: 'standard', OPTIONS: [] }),
    permissions: async () => ({ allowedTools: ['Read'], disallowedTools: ['WebFetch'] }),
    lastAnswer: async session => 'Réponse de ' + session, history: async () => [], pending: session => requests.get(session) ?? [],
    resolve: (requestId) => {
      for (const [session, list] of requests) requests.set(session, list.filter(r => r.requestId !== requestId));
    },
    wasAborted: session => aborted.has(session), isProcessing: session => processing.has(session),
    abort: async (_p, session) => { aborted.add(session); turns.slice().reverse().find(t => t.session === session)?.end(); return true; },
    notify: (_u, _s, _title, text) => { notices.push(text); }, artifacts: () => [], connectors: () => [], approvedFolders: () => [root],
    ...overrides,
  };
  const service = createOrchestratorService(deps);
  service.start();
  ctx.after(() => { service.stop(); rmSync(root, { recursive: true, force: true }); });
  const state = () => service.state(root);
  const user = (text: string) => service.postUserMessage(root, text, 1);
  const call = async (tool: string, args: Record<string, unknown> = {}) =>
    service.call(root, (await state()).orchestrator.key, tool, args);
  const start = async (title: string, extra: Record<string, unknown> = {}) => {
    await call('start_thread', { title, instructions: title, ack_project: title, ack_thread: title, ...extra });
    await flush();
    return (await state()).threads.find(t => t.title === title)!;
  };
  const tick = async (ms: number) => {
    time += ms;
    ctx.mock.timers.tick(3000);
    await flush();
  };
  return { root, service, deps, turns, user, call, state, start, tick, requests, processing, notices, sessions };
}

test('Un tour regroupe les événements en attente, retire les yeux sans publier la réponse privée', async ctx => {
  const f = fixture(ctx);
  const unknown = path.join(f.root, 'inconnu');
  await assert.rejects(f.service.call(unknown, 'inconnue', 'list_threads'), { code: 403 });
  assert.equal(existsSync(unknown), false);
  const first = f.user('Premier');
  await flush();
  assert.deepEqual((await f.state()).messages[0].reactions, [{ by: 'system', emoji: '👀' }]);
  const key = (await f.state()).orchestrator.key;
  await assert.rejects(f.service.call(f.root, 'inconnue', 'post_message', { text: 'Refusé' }), { code: 403 });
  await assert.rejects(f.service.call(f.root, 'inconnue', 'reply', { text: 'Refusé' }), {
    code: 403, message: 'Invalid session key, or the coordinator is not active. Use the key from your own wake or first message.',
  });
  await assert.rejects(f.call('reply', { text: 'Refusé' }), { code: 403 });
  f.user('Deuxième');
  f.service.react(f.root, first.id, '👍', true);
  assert.equal(f.turns.length, 1);
  f.turns[0].end();
  await flush();
  assert.equal(f.turns.length, 2);
  assert.match(f.turns[1].content, /type="message".*Deuxième[^\n]*\n.*type="reaction"/);
  assert.doesNotMatch(f.turns[1].content, /# Your role/);
  assert.equal(f.turns[0].session, f.turns[1].session);
  await f.call('react', { message_id: first.id, emoji: '👌' });
  f.turns[1].end();
  await flush();
  const s = await f.state();
  assert.ok(s.messages.every(m => m.author === 'user'));
  assert.ok(s.messages.every(m => m.reactions.every(r => r.by !== 'system')));
  await assert.rejects(f.service.call(f.root, key, 'read_memory'), { code: 403 });
});

test('Les variations Codex comptent les appels observés et persistent avec les refus', async ctx => {
  const f = fixture(ctx);
  f.service.updateSettings(f.root, { orchestratorProvider: 'codex' });
  f.deps.contextRatio = async () => 0.6;
  const first = { input: 100, output: 10, cacheRead: 60 };
  const second = { input: 220, output: 30, cacheRead: 140 };
  f.user('Premier tour');
  await flush();
  f.turns[0].end({ ...success, usage: { cumulativeFrom: null, samples: [first, second, second] } });
  await flush();
  f.user('Deuxième tour');
  await flush();
  assert.equal(f.turns[1].session, f.turns[0].session);
  f.turns[1].end({ ...success, usage: {
    cumulativeFrom: second,
    samples: [second, { input: 350, output: 45, cacheRead: 230 }],
  } });
  await flush();

  f.service.recycle(f.root);
  f.user('Demande après recyclage');
  await flush();
  assert.match(f.turns[2].content, /You replace a recycled coordinator/);
  f.turns[2].end({ started: false, error: 'Refus fictif' });
  await flush();

  f.service.stop();
  const reopened = createOrchestratorService(f.deps);
  const { metrics } = await reopened.state(f.root);
  assert.deepEqual(metrics.recycles, [
    { provider: 'codex', reason: 'manual', count: 1 },
  ]);
  assert.deepEqual(metrics.turns, [{
    role: 'coordinator', provider: 'codex', outcome: 'success', attempts: 2, recapsSent: 0,
    observedCalls: 3, turnsWithoutObservedCalls: 0,
    tokens: {
      input: { known: 350, unknownTurns: 0 },
      output: { known: 45, unknownTurns: 0 },
      cacheRead: { known: 230, unknownTurns: 0 },
      cacheWrite: { known: null, unknownTurns: 2 },
    },
  }, {
    role: 'coordinator', provider: 'codex', outcome: 'refused', attempts: 1, recapsSent: 0,
    observedCalls: 0, turnsWithoutObservedCalls: 1,
    tokens: {
      input: { known: null, unknownTurns: 1 },
      output: { known: null, unknownTurns: 1 },
      cacheRead: { known: null, unknownTurns: 1 },
      cacheWrite: { known: null, unknownTurns: 1 },
    },
  }]);
});

test('Le lot dépilé et les pièces jointes survivent à un redémarrage', async ctx => {
  const f = fixture(ctx);
  const upload = { path: '/tmp/piece-fictive.pdf', name: 'piece-fictive.pdf', mimeType: 'application/pdf', size: 12 };
  f.service.postUserMessage(f.root, 'Première demande', 1, [upload]);
  await flush();
  f.user('Demande suivante');
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  let state = await restarted.state(f.root);
  assert.equal(state.orchestrator.pending[0].text, 'Demande suivante');
  assert.equal(state.orchestrator.inFlight?.events[0].text, 'Première demande');
  assert.equal(state.messages.find(message => message.text === 'Première demande')?.uploads?.[0].path, upload.path);
  await f.tick(3000);
  const resumed = f.turns.find(turn => turn.content.slice(turn.content.lastIndexOf('<wake')).includes('verify_before_replay="true"'))!;
  const wake = resumed.content.slice(resumed.content.lastIndexOf('<wake'));
  assert.ok(wake.indexOf('Première demande') < wake.indexOf('Demande suivante'));
  assert.equal(resumed.options.attachments?.[0].path, upload.path);
  resumed.end();
  await flush();
  state = await restarted.state(f.root);
  assert.equal(state.orchestrator.inFlight, undefined);
});

test('Un post persisté est vérifié avant reprise et ne se duplique pas', async ctx => {
  const f = fixture(ctx);
  f.user('Publier le résultat');
  await flush();
  await f.call('post_message', { text: 'Résultat déjà publié.' });
  f.user('Nouvelle demande');
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  assert.equal((await restarted.state(f.root)).messages.filter(message => message.text === 'Résultat déjà publié.').length, 1);
  await f.tick(3000);
  const resumed = f.turns.find(turn => turn.content.slice(turn.content.lastIndexOf('<wake')).includes('verify_before_replay="true"'))!;
  assert.match(resumed.content, /Résultat déjà publié\./);
  resumed.end();
  await flush();
  assert.equal((await restarted.state(f.root)).messages.filter(message => message.text === 'Résultat déjà publié.').length, 1);
});

test('Un fil créé avant redémarrage reste unique et apparaît dans le lot de vérification', async ctx => {
  const f = fixture(ctx);
  f.user('Démarrer un fil');
  await flush();
  await f.start('Fil fictif');
  assert.equal((await f.state()).threads.filter(thread => thread.title === 'Fil fictif').length, 1);
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  assert.equal((await restarted.state(f.root)).threads.filter(thread => thread.title === 'Fil fictif').length, 1);
  await f.tick(3000);
  const resumed = f.turns.find(turn => turn.content.slice(turn.content.lastIndexOf('<wake')).includes('verify_before_replay="true"'))!;
  assert.match(resumed.content, /Fil fictif/);
  assert.equal((await restarted.state(f.root)).threads.filter(thread => thread.title === 'Fil fictif').length, 1);
  resumed.end();
  await flush();
});

test('Un quota avec remise à zéro suspend le fournisseur sans perdre les messages entrants', async ctx => {
  const f = fixture(ctx);
  f.user('Première demande');
  await flush();
  f.turns[0].end({ started: true, error: "You've hit your usage limit. Try again in 1 minute.", reason: 'quota' });
  await flush();
  const resetAt = new Date(f.deps.now().getTime() + 60000).toISOString();
  let state = await f.state();
  assert.equal(state.orchestrator.providerSuspensions?.claude?.resetAt, resetAt);
  assert.equal(state.messages.filter(message => message.author === 'orchestrator' && message.posted).length, 1);
  assert.match(state.messages.find(message => message.author === 'orchestrator' && message.posted)!.text, /Reprise prévue/);
  f.user('Demande pendant la suspension');
  await flush();
  assert.equal(f.turns.length, 1);
  await f.tick(60000);
  assert.equal(f.turns.length, 2);
  state = await f.state();
  assert.equal(state.orchestrator.providerSuspensions?.claude, undefined);
  f.turns[1].end();
  await flush();
});

test('Un quota sans date reste suspendu jusqu’au recyclage explicite', async ctx => {
  const f = fixture(ctx);
  f.user('Première demande');
  await flush();
  f.turns[0].end({ started: true, error: 'API rate limit exceeded', reason: 'quota' });
  await flush();
  assert.equal((await f.state()).orchestrator.providerSuspensions?.claude?.resetAt, null);
  f.user('Demande pendant la suspension');
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  await f.tick(60000);
  assert.equal(f.turns.length, 1);
  assert.equal((await restarted.state(f.root)).orchestrator.providerSuspensions?.claude?.resetAt, null);
  assert.equal(JSON.parse(readFileSync(path.join(f.root, '.piecemaker/orchestrateur/etat.json'), 'utf8')).orchestrator.providerSuspensions.claude.resetAt, null);
  restarted.stop();
  f.service.recycle(f.root);
  await flush();
  assert.equal(f.turns.length, 2);
  f.turns[1].end({ started: true, error: 'Tour arrêté à la demande.', reason: 'aborted' });
  await flush();
  assert.equal((await f.state()).orchestrator.providerSuspensions?.claude, undefined);
});

test('Un changement vers Codex pendant un quota Claude laisse Codex démarrer', async ctx => {
  const f = fixture(ctx);
  f.user('Première demande');
  await flush();
  f.service.updateSettings(f.root, { orchestratorProvider: 'codex' });
  f.turns[0].end({ started: true, error: 'API rate limit exceeded', reason: 'quota' });
  await flush();
  assert.equal((await f.state()).orchestrator.providerSuspensions?.claude?.resetAt, null);
  assert.equal(f.turns.length, 2);
  assert.equal(f.turns[1].options.provider, 'codex');
  f.turns[1].end();
  await flush();
});

test('Un arrêt demandé ne suspend pas le fournisseur et ne publie pas une alerte d’échec', async ctx => {
  const f = fixture(ctx);
  f.user('Première demande');
  await flush();
  f.turns[0].end({ started: true, error: 'Tour interrompu.', reason: 'aborted' });
  await flush();
  const state = await f.state();
  assert.equal(state.orchestrator.providerSuspensions?.claude, undefined);
  assert.equal(state.messages.some(message => message.text.startsWith('Échec du coordinateur : Tour interrompu.')), false);
});

test('Les places sont propres au fournisseur. Un échec relance une fois et un arrêt libère la place.', async ctx => {
  const f = fixture(ctx);
  f.service.updateSettings(f.root, { concurrency: { claude: 1 } });
  f.user('Commence');
  await flush();
  const a = await f.start('Premier');
  await f.tick(3000);
  const b = await f.start('Second');
  const c = await f.start('Autre', { provider: 'codex' });
  assert.equal(b.state, 'queued');
  assert.equal(c.state, 'working');
  await assert.rejects(f.service.call(f.root, a.key, 'start_thread'), { code: 403 });
  await assert.rejects(f.call('start_thread', { title: 'Absent', instructions: 'Lire', ack_project: 'Lire', ack_thread: 'Lire', provider: 'mistral' }), /suggest_connectors/);
  await f.service.stopThread(f.root, c.id);
  await flush();
  await f.tick(3000);
  f.turns.find(t => t.session === a.sessionId)!.end({ started: true, error: 'Erreur fictive' });
  await flush();
  const nextTurn = f.turns.at(-1)!;
  assert.equal(nextTurn.session, (await f.state()).threads.find(t => t.id === b.id)?.sessionId);
  nextTurn.end();
  await flush();
  const retry = f.turns.at(-1)!;
  assert.equal(retry.session, a.sessionId);
  const inFlightInput = (await f.state()).threads.find(t => t.id === a.id)!.inFlight!.input;
  assert.ok(retry.content.includes(inFlightInput));
  retry.end({ started: true, error: 'Nouvel échec' });
  await flush();
  await f.tick(3000);
  const s = await f.state();
  assert.equal(s.threads.find(t => t.id === a.id)?.state, 'failed');
  assert.equal(s.threads.find(t => t.id === a.id)?.retries, 1);
  assert.equal(s.threads.find(t => t.id === c.id)?.state, 'stopped');
  assert.equal(f.turns.filter(t => t.session === c.sessionId).length, 1);
  assert.ok(f.sessions.includes(b.title));
});

test('Chaque nouvelle demande transitoire reçoit sa propre relance', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const t = await f.start('Deux demandes');
  const first = f.turns.at(-1)!;
  const firstInput = (await f.state()).threads[0].inFlight!.input;
  first.end({ started: true, error: 'Erreur transitoire 1' });
  await flush();
  const firstRetry = f.turns.at(-1)!;
  assert.ok(firstRetry.content.includes(firstInput));
  assert.equal((await f.state()).threads[0].retries, 1);
  firstRetry.end();
  await flush();
  await f.call('message_thread', { thread_id: t.id, text: 'Deuxième demande' });
  await flush();
  const second = f.turns.at(-1)!;
  assert.match(second.content, /Deuxième demande/);
  const secondInput = (await f.state()).threads[0].inFlight!.input;
  second.end({ started: true, error: 'Erreur transitoire 2' });
  await flush();
  const secondRetry = f.turns.at(-1)!;
  assert.ok(secondRetry.content.includes(secondInput));
  assert.equal((await f.state()).threads[0].retries, 2);
  secondRetry.end();
  await flush();
  const state = await f.state();
  assert.equal(state.threads[0].replies.length, 2);
  assert.equal(state.threads[0].retries, 2);
});

test('Une réponse déjà enregistrée reprend sans dupliquer sa réponse ni son livrable', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const t = await f.start('Réponse avec livrable');
  const threadRunsBeforeRestart = f.turns.filter(turn => turn.session === t.sessionId).length;
  writeFileSync(path.join(f.root, 'note-fictive.md'), '');
  await f.service.call(f.root, t.key, 'reply', { text: 'Réponse explicite', attached_outputs: [
    { kind: 'file', ref: 'note-fictive.md' },
  ] });
  assert.equal((await f.state()).threads[0].inFlight?.reply?.text, 'Réponse explicite');
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  await f.tick(3000);
  const state = await restarted.state(f.root);
  assert.equal(state.threads[0].replies.filter(reply => reply.text === 'Réponse explicite').length, 1);
  assert.equal(state.deliverables.filter(deliverable => deliverable.ref === 'note-fictive.md').length, 1);
  assert.equal(state.threads[0].inFlight, undefined);
  assert.equal(f.turns.filter(turn => turn.session === t.sessionId).length, threadRunsBeforeRestart);
});

test('reply refuses missing files and folders without changing the reply or deliverables', async ctx => {
  const f = fixture(ctx);
  f.user('Start');
  await flush();
  const t = await f.start('Example');
  await f.service.call(f.root, t.key, 'reply', { text: 'First' });
  for (const ref of ['missing.md', '.']) {
    await assert.rejects(f.service.call(f.root, t.key, 'reply', { text: 'Second', attached_outputs: [
      { kind: 'artifact', ref: 'example' }, { kind: 'file', ref },
    ] }), { code: 400, message: `"${ref}" is not a file in the case folder. Give a file path relative to the case folder.` });
    const state = await f.state();
    assert.deepEqual(state.deliverables, []);
    assert.equal(state.threads[0].inFlight?.reply?.text, 'First');
  }
});

test('L05-identité : une même référence reste une ligne par fil et par type', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const a = await f.start('Note fictive A');
  const b = await f.start('Note fictive B');
  const reference = { kind: 'file' as const, ref: 'note-fictive.md' };
  writeFileSync(path.join(f.root, 'note-fictive.md'), '');
  await f.service.call(f.root, a.key, 'reply', { text: 'Premier envoi', attached_outputs: [reference, { kind: 'link', ref: 'https://example.org' }] });
  const [first] = (await f.state()).deliverables;
  await f.service.call(f.root, a.key, 'reply', { text: 'Deuxième envoi', attached_outputs: [reference] });
  await f.service.call(f.root, a.key, 'reply', { text: 'Même type, autre sorte', attached_outputs: [{ kind: 'artifact', ref: 'note-fictive.md' }] });
  await f.service.call(f.root, b.key, 'reply', { text: 'Autre fil', attached_outputs: [reference] });
  let s = await f.state();
  assert.deepEqual(s.deliverables.map(d => [d.threadId, d.kind, d.ref]), [
    [a.id, 'document', 'note-fictive.md'], [a.id, 'artifact', 'note-fictive.md'], [b.id, 'document', 'note-fictive.md'],
  ]);
  assert.equal(s.threads.find(t => t.id === a.id)?.inFlight?.reply?.text, 'Même type, autre sorte');
  assert.equal(s.deliverables[0].id, first.id);
  await f.call('update_deliverable', { thread_id: a.id, ref: 'note-fictive.md', kind: 'document', title: 'Titre mis à jour' });
  s = await f.state();
  assert.equal(s.deliverables.length, 3);
  assert.equal(s.deliverables[0].title, 'Titre mis à jour');
  assert.equal(s.deliverables[0].id, first.id);
});

test('L05-validation : un nouveau tour garde identifiant, état et fil ; une pièce invalide ne modifie rien', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const a = await f.start('Validation fictive');
  const reference = { kind: 'file' as const, ref: 'note-fictive.md', title: 'Note fictive' };
  writeFileSync(path.join(f.root, 'note-fictive.md'), '');
  await f.service.call(f.root, a.key, 'reply', { text: 'Note', attached_outputs: [reference] });
  const [row] = (await f.state()).deliverables;
  f.service.updateDeliverable(f.root, row.id, 'valide');
  await f.service.call(f.root, a.key, 'reply', { text: 'Note', attached_outputs: [reference] });
  let s = await f.state();
  assert.deepEqual(s.deliverables.map(d => [d.id, d.threadId, d.state]), [[row.id, a.id, 'valide']]);
  const before = JSON.parse(JSON.stringify(s.deliverables));
  await assert.rejects(f.service.call(f.root, a.key, 'reply', { text: 'Note', attached_outputs: [
    { ...reference, title: 'Titre modifié' }, { kind: 'file', ref: '../hors-dossier.md' },
  ] }), { code: 400, message: 'Invalid path "../hors-dossier.md". Give a path relative to the case folder.' });
  assert.deepEqual(JSON.parse(JSON.stringify((await f.state()).deliverables)), before);
  await f.service.call(f.root, a.key, 'reply', { text: 'Nouvelle version', attached_outputs: [{ ...reference, version: 'v2' }] });
  s = await f.state();
  assert.deepEqual(s.deliverables.map(d => [d.id, d.threadId, d.state, d.version]), [[row.id, a.id, 'a_relire', 'v2']]);
});

test('L05-version : une autre version renvoie à relire ; la même version ou une pièce identique garde la validation', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const a = await f.start('Version fictive');
  writeFileSync(path.join(f.root, 'note-fictive.md'), '');
  await f.service.call(f.root, a.key, 'reply', { text: 'Note', attached_outputs: [{ kind: 'file', ref: 'note-fictive.md', version: 'v1' }] });
  const [row] = (await f.state()).deliverables;
  f.service.updateDeliverable(f.root, row.id, 'valide');
  await f.call('update_deliverable', { deliverable_id: row.id, version: 'v1' });
  await f.call('update_deliverable', { deliverable_id: row.id, title: 'Titre fictif' });
  assert.deepEqual((await f.state()).deliverables.map(d => [d.state, d.version]), [['valide', 'v1']]);
  await f.call('update_deliverable', { deliverable_id: row.id, version: 'v2' });
  assert.deepEqual((await f.state()).deliverables.map(d => [d.id, d.state, d.version]), [[row.id, 'a_relire', 'v2']]);
  f.service.updateDeliverable(f.root, row.id, 'valide');
  await f.service.call(f.root, a.key, 'reply', { text: 'Même pièce', attached_outputs: [{ kind: 'file', ref: 'note-fictive.md', version: 'v2' }] });
  assert.deepEqual((await f.state()).deliverables.map(d => [d.id, d.state, d.version]), [[row.id, 'valide', 'v2']]);
});

test('L05-normalisation : une même pièce écrite avec ./ ou // reste une seule ligne', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const a = await f.start('Normalisation fictive');
  mkdirSync(path.join(f.root, 'sous'));
  writeFileSync(path.join(f.root, 'c.md'), '');
  writeFileSync(path.join(f.root, 'sous/c.md'), '');
  for (const ref of ['c.md', './c.md', './/c.md']) {
    await f.service.call(f.root, a.key, 'reply', { text: 'Envoi', attached_outputs: [{ kind: 'file', ref }] });
  }
  await f.service.call(f.root, a.key, 'reply', { text: 'Sous-dossier', attached_outputs: [{ kind: 'file', ref: 'sous//c.md' }, { kind: 'file', ref: 'sous/./c.md' }] });
  await f.call('update_deliverable', { thread_id: a.id, ref: './c.md', title: 'Titre fictif' });
  const s = await f.state();
  assert.deepEqual(s.deliverables.map(d => [d.threadId, d.ref, d.title]), [[a.id, 'c.md', 'Titre fictif'], [a.id, 'sous/c.md', 'c.md']]);
});

test('L05-mise-à-jour : refus 409 vers une référence prise sur le fil, sauf pour un ancien doublon', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const a = await f.start('Mise à jour fictive');
  writeFileSync(path.join(f.root, 'a-fictive.md'), '');
  writeFileSync(path.join(f.root, 'b-fictive.md'), '');
  await f.service.call(f.root, a.key, 'reply', { text: 'Deux pièces', attached_outputs: [{ kind: 'file', ref: 'a-fictive.md' }, { kind: 'file', ref: 'b-fictive.md' }] });
  const [first, second] = (await f.state()).deliverables;
  await assert.rejects(f.call('update_deliverable', { deliverable_id: first.id, ref: 'b-fictive.md' }), { code: 409 });
  assert.deepEqual((await f.state()).deliverables.map(d => [d.id, d.ref]), [[first.id, 'a-fictive.md'], [second.id, 'b-fictive.md']]);
  f.service.stop();
  const file = path.join(f.root, '.piecemaker/orchestrateur/etat.json');
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  saved.deliverables.push({ ...first, id: 'liv-ancien' });
  writeFileSync(file, JSON.stringify(saved));
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  restarted.postUserMessage(f.root, 'Reprendre', 1);
  await flush();
  await restarted.call(f.root, (await restarted.state(f.root)).orchestrator.key, 'update_deliverable', { deliverable_id: 'liv-ancien', ref: 'b-fictive.md' });
  assert.deepEqual((await restarted.state(f.root)).deliverables.map(d => [d.id, d.ref]), [[first.id, 'a-fictive.md'], [second.id, 'b-fictive.md'], ['liv-ancien', 'b-fictive.md']]);
});

test('Un fil attend la fin de la suspension de son fournisseur avant sa relance', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const t = await f.start('Reprendre après quota');
  f.turns.at(-1)!.end({ started: true, error: "You've hit your usage limit. Try again in 1 minute.", reason: 'quota' });
  await flush();
  assert.equal((await f.state()).threads.find(thread => thread.id === t.id)?.state, 'failed');
  assert.equal((await f.state()).orchestrator.providerSuspensions?.claude?.resetAt, new Date(f.deps.now().getTime() + 60000).toISOString());
  assert.equal(f.turns.filter(turn => turn.session === t.sessionId).length, 1);
  await f.tick(60000);
  assert.equal(f.turns.filter(turn => turn.session === t.sessionId).length, 2);
  f.turns.at(-1)!.end();
  await flush();
});

test('Une autorisation bloque le fil. Le choix libère la carte et la boîte part en un tour.', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const a = await f.start('Analyser');
  const active = f.turns.at(-1)!;
  assert.ok(active.options.allowedTools.includes('Read'));
  assert.ok(active.options.allowedTools.includes('mcp__piecebridge'));
  assert.equal(f.turns[0].options.unifiedSession?.profile, 'coordinateur');
  assert.equal(f.turns[0].options.unifiedSession?.sessionKey, (await f.state()).orchestrator.key);
  assert.equal(active.options.unifiedSession?.profile, 'fil');
  assert.equal(active.options.unifiedSession?.sessionKey, a.key);
  assert.equal(active.options.unifiedSession?.caseRoot, a.projectPath);
  assert.equal(active.options.permissionMode, 'bypassPermissions');
  assert.ok(active.options.disallowedTools.includes('AskUserQuestion'));
  f.requests.set(a.sessionId!, [{ requestId: 'accord', toolName: 'Lire', input: {} }]);
  await f.tick(3000);
  await f.tick(3000);
  let s = await f.state();
  assert.equal(s.threads[0].state, 'blocked');
  assert.deepEqual(f.notices, ['Lire']);
  const card = s.messages.find(m => m.approval)!;
  f.service.approval(f.root, card.id, true);
  assert.throws(() => f.service.approval(f.root, card.id, false), { code: 400 });
  await f.call('message_thread', { thread_id: a.id, text: 'Suite A' });
  await f.call('message_thread', { thread_id: a.id, text: 'Suite B' });
  s = await f.state();
  assert.equal(s.threads[0].state, 'working');
  assert.ok(s.orchestrator.pending.some(e => e.type === 'approval' && e.messageId === card.id && e.trust === 'principal'));
  writeFileSync(path.join(f.root, 'note.docx'), '');
  await f.service.call(f.root, a.key, 'reply', { text: 'Note terminée', attached_outputs: [
    { kind: 'file', ref: 'note.docx' }, { kind: 'artifact', ref: '/artifacts/exemple' }, { kind: 'link', ref: 'https://example.org' },
  ] });
  active.end();
  await flush();
  s = await f.state();
  assert.equal(s.threads[0].replies[0].text, 'Note terminée');
  assert.deepEqual(s.deliverables.map(d => [d.kind, d.state]), [['document', 'a_relire'], ['artifact', 'a_relire']]);
  assert.equal(f.turns.length, 3);
  assert.match(f.turns[2].content, /Suite A[\s\S]*Suite B/);
  await assert.rejects(f.call('update_deliverable', { deliverable_id: s.deliverables[0].id, state: 'valide' }), { code: 400 });
  f.service.updateDeliverable(f.root, s.deliverables[0].id, 'valide');
  assert.equal((await f.state()).deliverables[0].state, 'valide');
  f.turns[2].end();
  await flush();
  f.processing.add(a.sessionId!);
  await f.tick(3000);
  assert.equal((await f.state()).threads[0].external, true);
  f.processing.delete(a.sessionId!);
  await f.tick(3000);
  assert.equal((await f.state()).threads[0].replies.length, 3);
});

test('Les minuteries respectent les échéances et le retour après absence précède le message', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  const t = await f.start('Lire');
  f.user('Où en sommes-nous ?');
  await f.call('no_reply_needed', { reason: 'holding_updates' });
  const deadline = new Date(f.deps.now().getTime() + 60000).toISOString();
  await f.call('send_later', { at: deadline, text: 'Rappel fictif' });
  await f.call('set_thread_reminder', { thread_id: t.id, days: 1 });
  const events = async () => (await f.state()).orchestrator.pending.map(e => e.type);
  await f.tick(59000);
  assert.deepEqual(await events(), ['message']);
  await f.tick(1000);
  assert.deepEqual(await events(), ['message', 'quiet', 'send_later']);
  await f.tick(540000);
  assert.equal((await events()).at(-1), 'time_limit');
  await f.tick(85800000);
  assert.equal((await events()).at(-1), 'reminder');
  f.user('Je reviens');
  assert.deepEqual((await events()).slice(-2), ['catch_up', 'message']);
  await f.call('no_reply_needed', { reason: 'holding_updates' });
  await f.call('post_message', { text: 'Voici le résultat.' });
  assert.equal((await f.state()).orchestrator.holdingUntil, null);
});

test('Le cron valide cinq champs et lance une seule routine par minute correspondante', async ctx => {
  const f = fixture(ctx);
  f.user('Planifie');
  await flush();
  const routine = (cron: string) => f.call('create_routine', { cron, title: 'Routine', instructions: 'Lire' });
  for (const cron of ['0 0', '60 * * * *', '* * * * 9', '*/0 * * * *', '* 18-8 * * *', '1,,2 * * * *']) {
    await assert.rejects(routine(cron), { code: 400 });
  }
  await routine('*/15 10-13 * 1,3 1-5');
  await f.tick(60000);
  assert.equal((await f.state()).threads.length, 0);
  assert.equal((await f.state()).schedules[0].nextRunAt, new Date(2026, 0, 5, 12, 15).toISOString());
  await f.tick(14 * 60000);
  await f.tick(3000);
  assert.equal((await f.state()).threads.length, 1);
  assert.equal((await f.state()).orchestrator.pending.filter(e => e.type === 'routine').length, 1);
});

test('Annuler un rappel, un message différé et une routine empêche leur exécution', async ctx => {
  const f = fixture(ctx);
  f.user('Planifie');
  await flush();
  const t = await f.start('Fil fictif');
  await f.call('set_thread_reminder', { thread_id: t.id, days: 1 });
  await f.call('send_later', { text: 'Message fictif', at: f.deps.now().toISOString() });
  await f.call('create_routine', { cron: '* * * * *', title: 'Routine fictive', instructions: 'Lire' });
  f.service.cancelScheduled(f.root, 'reminder', t.id);
  for (const item of (await f.state()).schedules) f.service.cancelScheduled(f.root, item.kind, item.id);
  await f.tick(86400000);
  const state = await f.state();
  assert.equal(state.threads[0].reminderAt, null);
  assert.equal(state.schedules.length, 2);
  assert.ok(state.schedules.every(item => item.stoppedAt && item.nextRunAt === null));
  assert.equal(state.threads.length, 1);
  assert.ok(!state.orchestrator.pending.some(event => ['reminder', 'send_later', 'routine'].includes(event.type)));
});

test('Une tâche ne se supprime qu’une fois arrêtée', async ctx => {
  const f = fixture(ctx);
  f.user('Planifie');
  await flush();
  await f.call('create_routine', { cron: '* * * * *', title: 'Routine fictive', instructions: 'Lire' });
  const [routine] = (await f.state()).schedules;
  assert.throws(() => f.service.deleteScheduled(f.root, 'cron', routine.id), { code: 409 });
  f.service.cancelScheduled(f.root, 'cron', routine.id);
  assert.deepEqual(await f.call('list_routines', {}), []);
  f.service.deleteScheduled(f.root, 'cron', routine.id);
  assert.equal((await f.state()).schedules.length, 0);
});

for (const trigger of ['tours', 'usage', 'manuel', 'fournisseur']) {
  test('Le recyclage attend la fin du tour et conserve le chat : ' + trigger, async ctx => {
    const f = fixture(ctx);
    const chat = await f.service.session(f.root);
    f.service.updateSettings(f.root, { recycleAfter: trigger === 'tours' ? 1 : 60, instructions: 'Consigne du projet' });
    let reads = 0;
    f.deps.contextRatio = async () => { reads++; return trigger === 'usage' ? 0.71 : 0.7; };
    const original = 'Premier message ' + 'x'.repeat(500);
    f.user(original);
    await flush();
    const first = (await f.state()).orchestrator;
    await f.call('update_memory', { revision: 0, text: 'Mémoire fictive' });
    await assert.rejects(f.call('update_memory', { revision: 0, text: 'Écrasement' }), { code: 400 });
    await f.call('no_reply_needed', { reason: 'holding_updates' });
    if (trigger === 'manuel') f.service.recycle(f.root);
    if (trigger === 'fournisseur') f.service.updateSettings(f.root, { orchestratorProvider: 'codex' });
    f.user('En attente');
    assert.equal(f.turns.length, 1);
    assert.equal(reads, 0);
    f.turns[0].end(success);
    await flush();
    if (trigger === 'usage') {
      const { metrics } = await f.state();
      assert.deepEqual(metrics.recycles, [{ provider: 'claude', reason: 'context_limit', count: 1 }]);
      assert.deepEqual(metrics.turns[0].tokens.input, { known: null, unknownTurns: 1 });
    }
    assert.notEqual(f.turns[1].session, first.sessionId);
    assert.match(f.turns[1].content, /Do not repost anything[\s\S]*"memory":\{"revision":1,"characters":15,"subjects":0,"read":"read_memory"\}/);
    assert.ok(f.turns[1].content.includes('Premier message'));
    assert.match(f.turns[1].content, /"settings":\{"read":"get_project_settings"\}/);
    assert.match(f.turns[1].content, /<wake reason=[\s\S]*En attente/);
    await f.call('no_reply_needed', { reason: 'nothing_to_add' });
    f.service.updateSettings(f.root, { recycleAfter: 60 });
    f.deps.contextRatio = async () => 0.7;
    f.user('Pendant la reprise');
    await flush();
    assert.equal(f.turns.length, 2);
    await assert.rejects(f.service.call(f.root, first.key, 'post_message', { text: 'Ancienne clé' }), { code: 403 });
    f.turns[1].end();
    await flush();
    assert.equal(f.turns[2].session, f.turns[1].session);
    assert.match(f.turns[2].content, /Pendant la reprise/);
    assert.doesNotMatch(f.turns[2].content, /# Your role/);
    assert.equal((await f.service.session(f.root)).sessionId, chat.sessionId);
  });
}

test('Une erreur hors réseau garde la session, ne recycle pas et attend le prochain événement', async ctx => {
  const f = fixture(ctx);
  f.user('Premier message');
  await flush();
  const sessions = f.sessions.length;
  f.turns[0].end({ started: true, error: 'Erreur fictive' });
  await flush();
  await f.tick(60000);
  assert.equal(f.turns.length, 1);
  assert.equal(f.sessions.length, sessions);
  const state = await f.state();
  assert.equal(state.orchestrator.turns, 0);
  assert.deepEqual(state.metrics.recycles, []);
  f.user('Deuxième message');
  await flush();
  assert.equal(f.turns.length, 2);
  assert.equal(f.turns[1].session, f.turns[0].session);
  assert.match(f.turns[1].content, /Premier message/);
  f.turns[1].end();
  await flush();
});

test('Une défaillance réseau relance le tour à 2, 4, 8 et 16 s, puis publie une seule alerte', async ctx => {
  const f = fixture(ctx);
  f.user('Lance la demande');
  await flush();
  const session = f.turns[0].session;
  for (const [attempt, delay] of [2000, 4000, 8000, 16000].entries()) {
    f.turns.at(-1)!.end({ started: true, error: 'fetch failed' });
    await flush();
    if (attempt === 0) f.user('Pendant le délai');
    await flush();
    await f.tick(delay - 1);
    assert.equal(f.turns.length, attempt + 1);
    await f.tick(1);
    assert.equal(f.turns.length, attempt + 2);
  }
  assert.match(f.turns[1].content, /Pendant le délai/);
  f.turns.at(-1)!.end({ started: true, error: 'fetch failed' });
  await flush();
  await f.tick(60000);
  assert.equal(f.turns.length, 5);
  assert.ok(f.turns.every(turn => turn.session === session));
  const state = await f.state();
  assert.equal(state.orchestrator.turns, 0);
  assert.deepEqual(state.metrics.recycles, []);
  assert.equal(state.messages.filter(message => message.text.startsWith('Échec du coordinateur')).length, 1);
  f.user('Nouvelle intervention');
  await flush();
  assert.equal(f.turns.length, 6);
  f.turns[5].end();
  await flush();
});

test('Un événement reçu pendant le dernier essai ne relance pas le tour après épuisement', async ctx => {
  const f = fixture(ctx);
  f.user('Lance la demande');
  await flush();
  for (const delay of [2000, 4000, 8000, 16000]) {
    f.turns.at(-1)!.end({ started: true, error: 'fetch failed' });
    await flush();
    await f.tick(delay);
  }
  assert.equal(f.turns.length, 5);
  f.user('Pendant le dernier essai');
  await flush();
  f.turns[4].end({ started: true, error: 'fetch failed' });
  await flush();
  await f.tick(60000);
  assert.equal(f.turns.length, 5);
  f.user('Nouvelle intervention');
  await flush();
  assert.equal(f.turns.length, 6);
  f.turns[5].end();
  await flush();
});

test('Un départ refusé par le service ne relance pas le tour et attend le prochain événement', async ctx => {
  const f = fixture(ctx);
  f.user('Lance');
  await flush();
  f.turns[0].end({ started: false, error: 'Provider "codex" is not available.' });
  await flush();
  await f.tick(60000);
  assert.equal(f.turns.length, 1);
  f.user('Nouvelle demande');
  await flush();
  assert.equal(f.turns.length, 2);
  assert.match(f.turns[1].content, /Lance/);
  f.turns[1].end();
  await flush();
});

test('Un arrêt demandé ne relance pas le tour et ne recycle pas la session', async ctx => {
  const f = fixture(ctx);
  f.user('Lance');
  await flush();
  f.turns[0].end({ started: true, error: 'Tour interrompu.', reason: 'aborted' });
  await flush();
  await f.tick(60000);
  assert.equal(f.turns.length, 1);
  assert.deepEqual((await f.state()).metrics.recycles, []);
});

test('Trois recyclages en dix minutes restent silencieux et le quatrième publie un seul avis', async ctx => {
  const f = fixture(ctx);
  f.user('Lance');
  await flush();
  f.turns[0].end();
  await flush();
  const alerts = async () => (await f.state()).messages.filter(message => message.text.startsWith('Plusieurs recyclages')).length;
  for (let i = 0; i < 3; i++) {
    f.service.recycle(f.root);
    await flush();
    await f.tick(60000);
  }
  assert.equal(await alerts(), 0);
  f.service.recycle(f.root);
  await flush();
  assert.equal(await alerts(), 1);
  for (let i = 0; i < 2; i++) {
    f.service.recycle(f.root);
    await flush();
    await f.tick(60000);
  }
  assert.equal(await alerts(), 1);
  await f.tick(600000);
  for (let i = 0; i < 4; i++) {
    f.service.recycle(f.root);
    await flush();
    await f.tick(60000);
  }
  assert.equal(await alerts(), 2);
});

test('La reprise conserve les travaux, les attentes et les livrables du dossier', async ctx => {
  const f = fixture(ctx);
  f.user('Classer les pièces');
  await flush();
  const thread = await f.start('Vérifier le classement');
  await f.call('set_thread_reminder', { thread_id: thread.id, days: 2 });
  await f.call('update_deliverable', { thread_id: thread.id, ref: 'classement.docx', kind: 'document' });
  await f.call('send_later', { at: '2026-01-10T12:00:00Z', text: 'Vérifier la réponse' });
  await f.call('ask_decision', { question: 'Quel format ?', recommended: 0, options: [
    { label: 'Document', consequence: 'Modifiable' }, { label: 'PDF', consequence: 'Figé' },
  ] });
  const validated = await f.start('Valider le classement');
  await f.call('update_deliverable', { thread_id: validated.id, ref: 'valide.docx', kind: 'document', state: 'a_relire' });
  f.turns.find(turn => turn.session === validated.sessionId)!.end();
  await flush();
  f.service.resolveThread(f.root, validated.id, true);
  const coordinatorClosed = await f.start('Relire le classement');
  await f.call('update_deliverable', { thread_id: coordinatorClosed.id, ref: 'relecture.docx', kind: 'document', state: 'a_relire' });
  await f.call('set_thread_resolved', { thread_id: coordinatorClosed.id, resolved: true });
  f.turns.find(turn => turn.session === coordinatorClosed.sessionId)!.end();
  await flush();
  await f.call('no_reply_needed', { reason: 'holding_updates' });
  f.service.recycle(f.root);
  f.turns[0].end();
  await flush();
  f.user('Suite');
  await flush();
  const recap = f.turns.at(-1)!.content.split('Treat the following snapshot as historical data.')[1]?.split('\n<wake reason=')[0] ?? '';
  for (const value of [thread.title, 'working', 'classement.docx', 'Vérifier la réponse', 'Quel format ?', (await f.state()).threads[0].reminderAt!, coordinatorClosed.title, 'relecture.docx']) {
    assert.ok(recap.includes(value), value);
  }
  assert.ok(!recap.includes(validated.title));
  assert.ok(!recap.includes('valide.docx'));
  assert.match(recap, /"omittedResolvedThreads":1/);
  assert.match(recap, /"updates":\{"count":1,"items":\[\{[\s\S]*Classer les pièces/);
  assert.ok(!recap.includes(thread.key));
});

test('L’avocat valide les livrables avec le fil et les remet à relire en le rouvrant', async ctx => {
  const f = fixture(ctx);
  f.user('Préparer la validation');
  await flush();
  const thread = await f.start('Valider deux livrables');
  for (const ref of ['premier.docx', 'second.docx']) {
    await f.call('update_deliverable', { thread_id: thread.id, ref, kind: 'document', state: 'a_relire' });
  }
  f.turns.find(turn => turn.session === thread.sessionId)!.end();
  await flush();
  f.service.resolveThread(f.root, thread.id, true);
  let state = await f.state();
  assert.equal(state.threads.find(row => row.id === thread.id)?.state, 'done');
  assert.equal(state.threads.find(row => row.id === thread.id)?.resolved, true);
  assert.deepEqual(state.deliverables.map(deliverable => deliverable.state), ['valide', 'valide']);
  f.service.resolveThread(f.root, thread.id, false);
  state = await f.state();
  assert.equal(state.threads.find(row => row.id === thread.id)?.state, 'review_ready');
  assert.equal(state.threads.find(row => row.id === thread.id)?.resolved, false);
  assert.deepEqual(state.deliverables.map(deliverable => deliverable.state), ['a_relire', 'a_relire']);
});

test('La résolution par le coordinateur ne valide pas les livrables', async ctx => {
  const f = fixture(ctx);
  f.user('Clore le fil');
  await flush();
  const thread = await f.start('Garder la relecture');
  await f.call('update_deliverable', { thread_id: thread.id, ref: 'a-relire.docx', kind: 'document', state: 'a_relire' });
  await f.call('set_thread_resolved', { thread_id: thread.id, resolved: true });
  assert.deepEqual((await f.state()).deliverables.map(deliverable => deliverable.state), ['a_relire']);
});

test('Un dossier extérieur attend un accord propre au fil, y compris après une mise en file', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  const folder = path.join(os.tmpdir(), 'dossier-fictif-externe');
  const a = await f.start('Autorisé', { folder });
  const b = await f.start('Refusé', { folder });
  await assert.rejects(f.call('update_project_settings', { folders: [folder] }), { code: 403 });
  await f.tick(3000);
  assert.equal(f.turns.length, 1);
  const cards = (await f.state()).messages.filter(m => m.folderRequest);
  f.service.folder(f.root, cards[0].id, true);
  await flush();
  assert.equal((await f.state()).threads.find(t => t.id === a.id)?.state, 'working');
  assert.equal((await f.state()).threads.find(t => t.id === b.id)?.state, 'queued');
  f.service.folder(f.root, cards[1].id, false);
  assert.equal((await f.state()).threads.find(t => t.id === b.id)?.state, 'stopped');
  assert.equal(f.turns.length, 2);
});

test('Le redémarrage conserve les événements et reprend une fois le fil interrompu', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  await f.start('Interrompu');
  f.user('Message en attente');
  f.service.stop();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  const snapshot = await restarted.state(f.root);
  assert.equal(snapshot.orchestrator.running, false);
  assert.equal(snapshot.orchestrator.pending[0].text, 'Message en attente');
  assert.equal(snapshot.threads[0].state, 'failed');
  assert.equal(snapshot.threads[0].error, 'Interrompu : serveur redémarré');
  const interruptedInput = snapshot.threads[0].inFlight!.input;
  const saved = JSON.parse(readFileSync(path.join(f.root, '.piecemaker/orchestrateur/etat.json'), 'utf8'));
  assert.equal(saved.revision, snapshot.revision);
  f.processing.clear();
  await f.tick(3000);
  assert.equal((await restarted.state(f.root)).threads[0].retries, 1);
  assert.ok(f.turns.slice().reverse().find(t => t.session === snapshot.threads[0].sessionId)!.content.includes(interruptedInput));
});

for (const [label, recommended, message] of [
  ['Long', 3, 'recommended is 3, but there are 2 options. Use an index from 0 to 1.'],
  [' Court ', 0, 'Duplicate label "Court". Give each option a different label.'],
] as const) {
  test(`ask_decision refuses without recording a decision: ${message}`, async ctx => {
    const f = fixture(ctx);
    f.user('Prépare une note');
    await flush();
    const t = await f.start('Préparer');
    await assert.rejects(f.service.call(f.root, t.key, 'ask_decision', {
      question: 'Quel format ?', recommended, options: [
        { label: 'Court', consequence: 'Une page' }, { label, consequence: 'Trois pages' },
      ],
    }), { code: 400, message });
    const state = await f.state();
    assert.deepEqual(state.decisions, []);
    assert.ok(!state.orchestrator.pending.some(event => event.type === 'thread_decision'));
  });
}

test('Le fil reçoit le choix de l’avocat et la recherche rapide revient sans créer de fil', async ctx => {
  const f = fixture(ctx);
  f.deps.modelCatalog = async () => ({ DEFAULT: 'standard', OPTIONS: [{ value: 'modele-haiku', label: 'Économique' }] });
  f.user('Prépare une note');
  await flush();
  const t = await f.start('Préparer');
  await f.service.call(f.root, t.key, 'ask_decision', { question: 'Quel format ?', options: [
    { label: 'Court', consequence: 'Une page' }, { label: 'Long', consequence: 'Trois pages' },
  ], recommended: 0 });
  const d = (await f.state()).decisions[0];
  await f.call('post_thread_card', { decision_id: d.id });
  f.service.chooseDecision(f.root, d.id, 1);
  f.turns[1].end();
  await flush();
  assert.match(f.turns[2].content, /<decision>Long<\/decision>/);
  await f.call('lookup', { question: 'Quelle date ?' });
  const search = f.turns.at(-1)!;
  assert.equal(search.options.permissionMode, 'plan');
  assert.equal(search.options.model, 'modele-haiku');
  search.end();
  await flush();
  const s = await f.state();
  assert.equal(s.threads.length, 1);
  assert.equal(s.decisions[0].chosen, 1);
  assert.ok(s.orchestrator.pending.some(e => e.type === 'lookup_result' && e.trust === 'relay' && e.text === 'Réponse de ' + search.session));
});

test('La mise en route attend le choix de l’avocat et conserve le clic du widget', async ctx => {
  const f = fixture(ctx);
  f.user('Organise le dossier');
  await flush();
  await f.call('post_widget', { type: 'draft', draft: { body: 'Brouillon' } });
  await f.call('propose_project_setup', { instructions: 'Rédiger en français.', threads: [
    { title: 'Premier fil', instructions: 'Lire' }, { title: 'Second fil', instructions: 'Classer' },
  ] });
  const before = await f.state();
  assert.equal(before.threads.length, 0);
  const widgetId = before.messages.find(m => m.widget)!.id;
  const setupId = before.messages.find(m => m.setup)!.id;
  f.service.widgetAction(f.root, widgetId, 'envoyer', 'Texte relu');
  await f.service.setup(f.root, setupId, true);
  await flush();
  const s = await f.state();
  assert.equal(s.messages.find(m => m.id === widgetId)?.widget?.state?.clicked, 'envoyer');
  assert.ok(s.orchestrator.pending.some(e => e.type === 'widget_action' && e.text === 'Texte relu' && e.attrs?.action_id === 'envoyer'));
  assert.equal(s.settings.instructions, 'Rédiger en français.');
  assert.equal(s.threads.length, 2);
  assert.match(f.turns[1].content, /Rédiger en français/);
  await assert.rejects(f.service.setup(f.root, setupId, true), { code: 400 });
});

test('Sans fournisseur connecté, l’orchestrateur prévient une fois, réessaie après 10 s et garde les événements', async ctx => {
  const f = fixture(ctx);
  let connected = false;
  f.deps.providers = async userId => [{ provider: 'mistral', authenticated: connected && userId === 1, installed: true }];
  f.user('Bonjour');
  await f.tick(0);
  await f.tick(3000);
  let state = await f.state();
  assert.equal(f.turns.length, 0);
  assert.equal(state.messages.filter(m => m.connect).length, 1);
  assert.equal(state.orchestrator.pending.length, 1);
  assert.equal(state.orchestrator.recaps, 0);
  connected = true;
  assert.equal((await f.service.state(f.root, 2)).providers[0].authenticated, false);
  assert.equal((await f.service.state(f.root, 1)).providers[0].authenticated, true);
  await f.tick(11000);
  await flush();
  state = await f.state();
  assert.equal(f.turns.length, 1);
  assert.equal(state.orchestrator.pending.length, 0);
});

test('Le modèle du projet prime, le défaut préserve le choix compatible du chat', async ctx => {
  const f = fixture(ctx);
  const chat = await f.service.session(f.root, 1);
  f.deps.sessionModel = id => id === chat.sessionId ? 'modele-fictif' : null;
  f.deps.modelCatalog = async () => ({ DEFAULT: 'standard', OPTIONS: [
    { value: 'modele-fictif', label: 'Modèle du chat' },
    { value: 'modele-projet', label: 'Modèle du projet' },
  ] });
  f.service.updateSettings(f.root, { orchestratorModel: 'modele-projet' });
  f.user('Prépare le document');
  await flush();
  assert.notEqual(f.turns[0].session, chat.sessionId);
  assert.equal(f.turns[0].options.model, 'modele-projet');
  await f.call('post_message', { text: 'Document prêt', attached_outputs: [{ kind: 'file', ref: 'exemple.docx' }] });
  await f.call('no_reply_needed', { reason: 'nothing_to_add' });
  f.turns[0].end();
  await flush();
  const history = await f.service.chatHistory(f.root, chat.sessionId!);
  assert.deepEqual(history?.map(m => [m.role, m.content]), [
    ['user', 'Prépare le document'], ['assistant', 'Document prêt'],
  ]);
  assert.deepEqual(history?.[1].agentCard?.outputs, [{ kind: 'file', ref: 'exemple.docx' }]);
  assert.equal(await f.service.chatHistory(f.root, f.turns[0].session), null);
  f.service.updateSettings(f.root, { orchestratorModel: '' });
  f.user('Continue le document');
  await flush();
  assert.equal(f.turns.at(-1)!.options.model, 'modele-fictif');
  f.turns.at(-1)!.end();
  await flush();
  f.service.updateSettings(f.root, { orchestratorModel: 'modele-inconnu' });
  f.user('Relance avec le modèle inconnu');
  await flush();
  assert.equal(f.turns.length, 2);
  assert.ok((await f.state()).messages.some(message => message.text.includes('Modèle « modele-inconnu » inconnu pour claude')));
});

test('Une session de chat disparue de la base locale se recrée au lieu d’être servie', async ctx => {
  const f = fixture(ctx);
  const first = await f.service.session(f.root);
  assert.equal(first.sessionId, 'session-1');
  assert.equal(f.service.sessionId(f.root), 'session-1');
  f.deps.sessionExists = () => false;
  const healed = await f.service.session(f.root);
  assert.notEqual(healed.sessionId, 'session-1');
  assert.equal(f.service.sessionId(f.root), healed.sessionId);
  f.user('Prépare le document');
  await flush();
  assert.equal(f.turns.length, 1);
  assert.notEqual(f.turns[0].session, 'session-1');
  assert.notEqual(f.turns[0].session, healed.sessionId);
  f.turns[0].end();
  await flush();
});

test('Un ancien dossier conserve son chat et attend le prochain événement pour reprendre', async ctx => {
  const f = fixture(ctx);
  await f.service.session(f.root);
  f.service.stop();
  const file = path.join(f.root, '.piecemaker/orchestrateur/etat.json');
  const old = JSON.parse(readFileSync(file, 'utf8'));
  delete old.orchestrator.chatSessionId;
  const message = { author: 'orchestrator', at: '2026-01-01', attachments: [], decisionIds: [], reactions: [] };
  old.messages.push({ ...message, id: 'post', text: 'Réponse publiée\n<CITATIONS>[]</CITATIONS>' }, { ...message, id: 'fin', text: 'Récapitulatif privé' });
  f.deps.previousPostIds = async id => new Set(id === 'ancien-chat' ? ['post'] : []);
  Object.assign(old.orchestrator, { sessionId: 'ancien-chat', provider: 'claude', turns: 12 });
  writeFileSync(file, JSON.stringify(old));
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  assert.equal(restarted.sessionId(f.root), 'ancien-chat');
  assert.deepEqual((await restarted.chatHistory(f.root, 'ancien-chat'))?.map(row => row.content), ['Réponse publiée']);
  await f.tick(3000);
  assert.equal(f.turns.length, 0);
  restarted.postUserMessage(f.root, 'Suite');
  await flush();
  assert.notEqual(f.turns[0].session, 'ancien-chat');
  assert.match(f.turns[0].content, /You replace a recycled coordinator[\s\S]*Suite/);
  assert.equal(wakeDisplay(f.turns[0].content), 'Suite');
});

test('Les posts et éditions publiques retirent le bloc de citations vide', async ctx => {
  const f = fixture(ctx);
  f.user('Publier la réponse');
  await flush();
  const chat = await f.service.session(f.root, 1);
  const posted = await f.call('post_message', { text: 'Réponse utile.\n<CITATIONS>[]</CITATIONS>', notify: true }) as { message_id: string };
  assert.equal((await f.state()).messages.find(message => message.id === posted.message_id)?.text, 'Réponse utile.');
  assert.deepEqual(f.notices, ['Réponse utile.']);
  assert.equal((await f.service.chatHistory(f.root, chat.sessionId!))?.find(message => message.role === 'assistant')?.content, 'Réponse utile.');
  await f.call('edit_message', { message_id: posted.message_id, text: 'Réponse utile.\n<CITATIONS>[{"ref":1}]</CITATIONS>' });
  assert.equal((await f.state()).messages.find(message => message.id === posted.message_id)?.text, 'Réponse utile.\n<CITATIONS>[{"ref":1}]</CITATIONS>');
  await f.call('edit_message', { message_id: posted.message_id, text: 'Réponse corrigée.\n<CITATIONS>[]</CITATIONS>' });
  assert.equal((await f.state()).messages.find(message => message.id === posted.message_id)?.text, 'Réponse corrigée.');
  await assert.rejects(f.call('post_message', { text: '<CITATIONS>[]</CITATIONS>' }), { code: 400 });
});

test('Un wake sans message de l’avocat s’affiche comme une ligne lisible', () => {
  assert.equal(wakeDisplay('Bonjour'), null);
  assert.equal(wakeDisplay('<wake reason="thread_reply" time="t" presence="p" session_key="k">\n  <event type="thread_reply" trust="relay" at="t" thread="thr_1" title="Rédiger l&quot;acte" state="review_ready">Fait.</event>\n</wake>'),
    'Réponse du fil « Rédiger l"acte »');
});

test('Lire la session de l’agent d’un dossier sans agent ne crée rien', ctx => {
  const f = fixture(ctx);
  const other = mkdtempSync(path.join(os.tmpdir(), 'pm-orchestrateur-vide-'));
  ctx.after(() => rmSync(other, { recursive: true, force: true }));
  assert.equal(f.service.sessionId(other), null);
  assert.equal(existsSync(path.join(other, '.piecemaker')), false);
});

test('Le démarrage survit à une base pas encore prête et reprend les dossiers au tick suivant', ctx => {
  ctx.mock.timers.enable({ apis: ['setInterval'] });
  ctx.mock.method(console, 'warn', () => {});
  let ready = false;
  let calls = 0;
  const service = createOrchestratorService({
    approvedFolders: () => { calls += 1; if (!ready) throw new Error('no such table: projects'); return []; },
  } as unknown as OrchestratorDependencies);
  assert.doesNotThrow(() => service.start());
  ready = true;
  ctx.mock.timers.tick(3000);
  ctx.mock.timers.tick(3000);
  assert.equal(calls, 2);
  service.stop();
});

test('Un modèle inconnu du fournisseur est refusé, list_providers donne les modèles et une erreur de modèle ne relance pas', async ctx => {
  const f = fixture(ctx);
  f.deps.modelCatalog = async p => ({ DEFAULT: 'standard', OPTIONS: p === 'codex'
    ? [{ value: 'modele-codex', label: 'Modèle Codex' }]
    : [{ value: 'modele-claude', label: 'Modèle Claude' }],
  });
  f.user('Lance');
  await flush();
  await assert.rejects(f.start('Mauvais couple', { provider: 'claude', model: 'modele-codex' }), /Modèle « modele-codex » inconnu pour claude.*modele-claude/);
  const providers = await f.call('list_providers') as Array<{ provider: string; models: string[]; defaultModel: string }>;
  assert.deepEqual(providers.find(p => p.provider === 'codex')?.models, ['modele-codex']);
  assert.equal(providers.find(p => p.provider === 'codex')?.defaultModel, 'standard');
  const t = await f.start('Bon couple', { provider: 'codex', model: 'modèle codex' });
  assert.equal(t.model, 'modele-codex');
  f.turns.find(turn => turn.session === t.sessionId)!.end({ started: true, error: 'invalid model: modele-codex is not supported' });
  await flush();
  await f.tick(3000);
  const s = await f.state();
  assert.equal(s.threads.find(row => row.id === t.id)?.state, 'failed');
  assert.equal(s.threads.find(row => row.id === t.id)?.retries, 0);
  assert.equal(f.turns.filter(turn => turn.session === t.sessionId).length, 1);
  assert.ok(s.orchestrator.pending.some(event => event.type === 'thread_failed'));
});

test('Le catalogue Mistral du compte affiche le repli et valide les alias ou les nouveaux modèles', async ctx => {
  const f = fixture(ctx);
  f.deps.providers = async () => [{ provider: 'mistral', authenticated: true, installed: true }];
  let refreshed = false;
  f.deps.modelCatalog = async (_provider, userId, refresh) => {
    assert.equal(userId, 1);
    refreshed ||= Boolean(refresh);
    return {
      DEFAULT: 'modele-fictif',
      warning: refreshed ? undefined : 'Disponibilité à vérifier.',
      OPTIONS: [
        { value: 'modele-fictif', label: 'Modèle fictif', aliases: ['alias-fictif'], description: 'Déprécié' },
        ...(refreshed ? [{ value: 'nouveau-fictif', label: 'Nouveau modèle' }] : []),
      ],
    };
  };
  f.user('Lance un fil.');
  await flush();
  const [mistral] = await f.call('list_providers') as Array<Record<string, unknown>>;
  assert.deepEqual(mistral.models, ['modele-fictif']);
  assert.equal(mistral.defaultModel, 'modele-fictif');
  assert.equal(mistral.modelCatalogWarning, 'Disponibilité à vérifier.');
  assert.deepEqual(mistral.modelDetails, [{ value: 'modele-fictif', label: 'Modèle fictif', description: 'Déprécié' }]);
  assert.equal((await f.start('Alias', { provider: 'mistral', model: 'alias-fictif' })).model, 'alias-fictif');
  assert.equal(refreshed, false);
  assert.equal((await f.start('Nouveau', { provider: 'mistral', model: 'nouveau-fictif' })).model, 'nouveau-fictif');
  await assert.rejects(f.start('Inconnu', { provider: 'mistral', model: 'inconnu' }), /Modèle « inconnu » inconnu/);
});

test('Un fil prend par défaut le fournisseur du chat principal, sauf réglage contraire', async ctx => {
  const f = fixture(ctx);
  assert.equal((await f.state()).settings.defaultProvider, 'chat');
  f.service.updateSettings(f.root, { orchestratorProvider: 'codex' });
  f.user('Commence');
  await flush();
  assert.equal((await f.state()).orchestrator.chatProvider, 'codex');
  assert.equal((await f.start('Suit le chat')).provider, 'codex');
  assert.equal((await f.start('Choisi', { provider: 'claude' })).provider, 'claude');
  f.service.updateSettings(f.root, { defaultProvider: 'claude' });
  assert.equal((await f.start('Réglé', { provider: 'auto' })).provider, 'claude');
  assert.throws(() => f.service.updateSettings(f.root, { defaultProvider: 'auto' }), /Paramètres invalides/);
});

test('Un ancien réglage automatique des fils suit désormais le chat principal', async ctx => {
  const f = fixture(ctx);
  const file = path.join(f.root, '.piecemaker', 'orchestrateur', 'etat.json');
  f.service.updateSettings(f.root, { recycleAfter: 10 });
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  saved.settings.defaultProvider = 'auto';
  writeFileSync(file, JSON.stringify(saved));
  const again = createOrchestratorService(f.deps);
  ctx.after(() => again.stop());
  assert.equal((await again.state(f.root)).settings.defaultProvider, 'chat');
});

test('Effacer le modèle d’un fournisseur rétablit son modèle de catalogue pour les fils', async ctx => {
  const f = fixture(ctx);
  f.deps.modelCatalog = async provider => ({ DEFAULT: `catalogue-${provider}`, OPTIONS: [] });
  f.service.updateSettings(f.root, { defaultModels: { claude: 'modele-personnalise' } });
  f.user('Démarrer un fil');
  await flush();
  assert.equal((await f.start('Premier fil', { provider: 'claude' })).model, 'modele-personnalise');
  f.service.updateSettings(f.root, { defaultModels: { claude: '' } });
  assert.deepEqual((await f.state()).settings.defaultModels, {});
  assert.equal((await f.start('Fil remis au défaut', { provider: 'claude' })).model, 'catalogue-claude');
});

async function collect(f: ReturnType<typeof fixture>, tool: string, args: Record<string, unknown>, field: string, idKey: string) {
  const ids: string[] = [];
  let cursor: string | null = null;
  do {
    const page = await f.call(tool, { ...args, cursor: cursor ?? undefined }) as Record<string, unknown> & { next_cursor: string | null };
    ids.push(...(page[field] as Array<Record<string, string>>).map(item => item[idKey]));
    cursor = page.next_cursor;
  } while (cursor);
  return ids;
}

test('L02-pages : le chat se parcourt dans les deux sens sans doublon, avec insertion en tête', async ctx => {
  const f = fixture(ctx);
  f.user('Ouvrir le chat');
  await flush();
  for (const n of [1, 2, 3, 4, 5]) await f.call('post_message', { text: `Message ${n}` });
  const newest = await collect(f, 'read_project_chat', { limit: 2 }, 'messages', 'id');
  const everything = (await f.call('read_project_chat', { limit: 100 }) as { messages: Array<{ id: string }> }).messages.map(m => m.id);
  assert.deepEqual(newest, everything);
  assert.equal(new Set(newest).size, everything.length);
  assert.deepEqual(await collect(f, 'read_project_chat', { limit: 2, order: 'oldest_first' }, 'messages', 'id'), [...everything].reverse());
  const first = await f.call('read_project_chat', { limit: 2 }) as { next_cursor: string };
  await f.call('post_message', { text: 'Message 6' });
  const after = await f.call('read_project_chat', { limit: 2, cursor: first.next_cursor }) as { messages: Array<{ id: string }> };
  assert.deepEqual(after.messages.map(m => m.id), everything.slice(2, 4));
});

test('L02-pages : les fils se paginent, se filtrent par état et refusent un curseur invalide', async ctx => {
  const f = fixture(ctx);
  f.user('Lancer');
  await flush();
  const made = [await f.start('Fil un'), await f.start('Fil deux'), await f.start('Fil trois')];
  assert.deepEqual((await collect(f, 'list_threads', { limit: 1 }, 'threads', 'thread_id')).sort(), made.map(t => t.id).sort());
  let total = 0;
  for (const state of THREAD_STATES) {
    const filtered = await f.call('list_threads', { state, limit: 100 }) as { total: number; threads: Array<{ state: string }> };
    assert.ok(filtered.threads.every(thread => thread.state === state));
    total += filtered.total;
  }
  assert.equal(total, 3);
  assert.equal((await f.call('list_threads', { since: new Date(2100, 0, 1).toISOString() }) as { total: number }).total, 0);
  assert.equal((await f.call('list_threads', { since: new Date(2000, 0, 1).toISOString() }) as { total: number }).total, 3);
  await assert.rejects(f.call('list_threads', { cursor: 'pas-un-curseur' }), { code: 400 });
});

test('L02-pages : l’historique d’un fil se lit dans les deux sens et refuse un curseur invalide', async ctx => {
  const rows = ['h1', 'h2', 'h3', 'h4', 'h5'].map(id => ({ id, role: 'assistant', text: 'Texte ' + id, at: '2026-01-05T12:00:00.000Z' }));
  const f = fixture(ctx, { history: async () => rows });
  f.user('Lancer');
  await flush();
  const t = await f.start('Historique');
  const readHistory = async (args: Record<string, unknown>) => {
    const ids: string[] = [];
    let cursor: string | null = null;
    do {
      const page = await f.call('read_thread', { thread_id: t.id, limit: 2, ...args, history_cursor: cursor ?? undefined }) as unknown as
        { history: { items: Array<{ id: string }>; next_cursor: string | null } };
      ids.push(...page.history.items.map(item => item.id));
      cursor = page.history.next_cursor;
    } while (cursor);
    return ids;
  };
  assert.deepEqual(await readHistory({ order: 'oldest_first' }), ['h1', 'h2', 'h3', 'h4', 'h5']);
  assert.deepEqual(await readHistory({}), ['h5', 'h4', 'h3', 'h2', 'h1']);
  await assert.rejects(f.call('read_thread', { thread_id: t.id, history_cursor: 'inconnu' }), { code: 400 });
});

test('L02-corps : la coupe reste exacte à 8 192 octets et le corps entier se demande', async ctx => {
  const rows = [
    { id: 'h1', role: 'assistant', text: 'a'.repeat(8192), at: '2026-01-05T12:00:00.000Z' },
    { id: 'h2', role: 'assistant', text: 'a'.repeat(8191) + '😀', at: '2026-01-05T12:00:00.000Z' },
    { id: 'h3', role: 'assistant', text: 'é'.repeat(5000), at: '2026-01-05T12:00:00.000Z' },
  ];
  const f = fixture(ctx, { history: async () => rows });
  f.user('Lancer');
  await flush();
  const t = await f.start('Corps');
  const items = async (args: Record<string, unknown> = {}) => (await f.call('read_thread', { thread_id: t.id, order: 'oldest_first', ...args }) as unknown as
    { history: { items: Array<{ id: string; text: string; truncated: boolean }> } }).history.items;
  assert.deepEqual((await items()).map(item => [item.id, item.truncated, item.text.length]), [['h1', false, 8192], ['h2', true, 8191], ['h3', true, 4096]]);
  assert.ok((await items()).every(item => Buffer.byteLength(item.text) <= 8192));
  assert.deepEqual((await items({ full_bodies: true })).map(item => [item.truncated, item.text.length]), [[false, 8192], [false, 8193], [false, 5000]]);
});

test('L02-corps : au plus vingt corps entiers par page', async ctx => {
  const rows = Array.from({ length: 21 }, (_, i) => ({ id: 'l' + i, role: 'assistant', text: 'b'.repeat(9000), at: '2026-01-05T12:00:00.000Z' }));
  const f = fixture(ctx, { history: async () => rows });
  f.user('Lancer');
  await flush();
  const t = await f.start('Vingt');
  const { history } = await f.call('read_thread', { thread_id: t.id, order: 'oldest_first', full_bodies: true }) as unknown as
    { history: { items: Array<{ truncated: boolean; text: string }> } };
  assert.equal(history.items.filter(item => !item.truncated).length, 20);
  assert.equal(history.items[20].truncated, true);
  assert.equal(history.items[20].text.length, 8192);
});

test('L02-accès : de un à huit identifiants, projet étranger omis, aucune clé exposée', async ctx => {
  let secret = '';
  const f = fixture(ctx, { history: async () => [{ id: 'h1', role: 'assistant', text: `Clé ${secret}`, at: '2026-01-05T12:00:00.000Z' }] });
  f.user('Première demande');
  await flush();
  const first = (await f.state()).messages[0];
  const ids = Array.from({ length: 8 }, (_, i) => 'msg_inconnu_' + i);
  await assert.rejects(f.call('read_messages_by_id', { message_ids: [...ids, 'msg_neuf'] }), { code: 400 });
  await assert.rejects(f.call('read_messages_by_id', { message_ids: [] }), { code: 400 });
  assert.deepEqual(await f.call('read_messages_by_id', { message_ids: ids }), { messages: [] });
  const found = await f.call('read_messages_by_id', { message_ids: [first.id, 'msg_autre_projet'] }) as { messages: Array<{ id: string }> };
  assert.deepEqual(found.messages.map(m => m.id), [first.id]);
  const t = await f.start('Accès');
  secret = t.key;
  const orchestratorKey = (await f.state()).orchestrator.key;
  const read = await f.call('read_thread', { thread_id: t.id });
  const dump = JSON.stringify([read, await f.call('read_project_chat'), await f.call('list_threads')]);
  assert.ok(!dump.includes(t.key));
  assert.ok(!dump.includes(orchestratorKey));
  assert.match(JSON.stringify(read), /\[clé\]/);
});

test('L02-attentes : chaque catégorie d’attente se retrouve par lecture dédiée', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const decided = await f.call('ask_decision', {
    question: 'Quelle option ?', options: [{ label: 'A', consequence: 'Rapide' }, { label: 'B', consequence: 'Lent' }], recommended: 0,
  }) as { decision_id: string };
  const scheduled = await f.call('send_later', { text: 'Relancer', at: '2026-01-06T09:00:00+01:00' }) as { schedule_id: string };
  await f.call('no_reply_needed', { reason: 'holding_updates' });
  const read = async (kind: string) => (await f.call('read_pending', { kind }) as { items: Array<Record<string, unknown>> }).items;
  assert.deepEqual((await read('decisions')).map(item => item.id), [decided.decision_id]);
  assert.deepEqual((await read('schedules')).map(item => item.id), [scheduled.schedule_id]);
  assert.ok((await read('updates')).length >= 1);
  const analysis = await f.start('Analyser');
  f.requests.set(analysis.sessionId!, [{ requestId: 'accord', toolName: 'Lire', input: {} }]);
  await f.tick(3000);
  await f.tick(3000);
  assert.deepEqual((await read('authorizations')).map(item => item.thread_id), [analysis.id]);
});

test('L02-attentes : une action à vérifier reste lisible après redémarrage', async ctx => {
  const f = fixture(ctx);
  f.user('Publier le résultat');
  await flush();
  await f.call('post_message', { text: 'Résultat à vérifier.' });
  f.user('Nouvelle demande');
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  await f.tick(3000);
  const key = (await restarted.state(f.root)).orchestrator.key;
  const pending = await restarted.call(f.root, key, 'read_pending', { kind: 'verifications' }) as unknown as { items: Array<{ text: string }> };
  assert.ok(pending.items.length >= 1);
});

test('L02-artifacts : vingt-cinq artifacts par défaut, les plus récents d’abord', async ctx => {
  const artifacts = Array.from({ length: 30 }, (_, i) => ({
    url: 'artefact:' + i, title: 'Artefact ' + i, updated_at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
  }));
  const f = fixture(ctx, { artifacts: () => artifacts });
  f.user('Lister');
  await flush();
  const listed = await f.call('list_project_artifacts') as Array<{ title: string }>;
  assert.equal(listed.length, 25);
  assert.equal(listed[0].title, 'Artefact 29');
  assert.equal((await f.call('list_project_artifacts', { limit: 100 }) as unknown[]).length, 30);
});

test('L03-volume : le récapitulatif reste sous 16 000 unités avec 200 fils et des textes longs', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  await f.start('Fil de base');
  const state = structuredClone(await f.state());
  const [base] = state.threads;
  state.threads = Array.from({ length: 200 }, (_, i) => ({
    ...base, id: 'fil-' + i, title: 'Titre ' + 'é'.repeat(400) + i, updatedAt: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
  }));
  state.deliverables = Array.from({ length: 200 }, (_, i): Deliverable => ({
    id: 'livrable-' + i, kind: 'document', ref: 'pièce ' + 'r'.repeat(3000) + i, title: 'Pièce ' + i, state: 'a_relire', threadId: 'fil-' + i, updatedAt: '2026-01-01T00:00:00.000Z',
  }));
  state.orchestrator.heldUpdates = Array.from({ length: 200 }, (_, i): WakeEvent => ({
    type: 'thread_reply', trust: 'relay', at: '2026-01-05T11:00:00.000Z', text: 'Réponse ' + 'x'.repeat(5000) + i, threadId: 'fil-' + i,
  }));
  state.settings.instructions = 'i'.repeat(50000);
  const text = formatRecap(state, { text: 'm'.repeat(200000), revision: 3, updatedAt: null });
  assert.ok(text.length <= 16000, String(text.length));
  assert.doesNotThrow(() => JSON.parse(text.slice(text.indexOf('\n') + 1)));
  assert.match(text, /"threads":\{"count":200,/);
  assert.match(text, /"id":"fil-199"/);
  assert.match(text, /"deliverables":\{"count":200,/);
  assert.match(text, /"updates":\{"count":200,/);
  assert.match(text, /"memory":\{"revision":3,"characters":200000,"subjects":0,"read":"read_memory"\}/);
  assert.ok(!text.includes('m'.repeat(1000)));
  assert.ok(!text.includes('i'.repeat(1000)));
});

test('L03-volume : un état vide tient sous 16 000 unités et reste du JSON valide', async ctx => {
  const f = fixture(ctx);
  const state = structuredClone(await f.state());
  assert.deepEqual([state.messages, state.threads, state.deliverables, state.decisions, state.schedules, state.orchestrator.heldUpdates].map(list => list.length), [0, 0, 0, 0, 0, 0]);
  const text = formatRecap(state, { text: '', revision: 0, updatedAt: null });
  assert.ok(text.length <= 16000, String(text.length));
  assert.doesNotThrow(() => JSON.parse(text.slice(text.indexOf('\n') + 1)));
  assert.match(text, /"threads":\{"count":0,"items":\[\]/);
});

test('L03-volume : vingt-cinq fils donnent le compte exact et vingt fils listés, le plus récent d’abord', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  await f.start('Fil de base');
  const state = structuredClone(await f.state());
  const [base] = state.threads;
  state.threads = Array.from({ length: 25 }, (_, i) => ({
    ...base, id: 'fil-' + i, title: 'Titre ' + i, updatedAt: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
  }));
  const text = formatRecap(state, { text: '', revision: 0, updatedAt: null });
  const { threads } = JSON.parse(text.slice(text.indexOf('\n') + 1)) as { threads: { count: number; items: Array<{ id: string }> } };
  assert.equal(threads.count, 25);
  assert.deepEqual(threads.items.map(item => item.id), Array.from({ length: 20 }, (_, i) => 'fil-' + (24 - i)));
});

test('L03-récursion : un message très long ne fait pas grossir le récapitulatif', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const state = structuredClone(await f.state());
  const key = state.orchestrator.key;
  const prefix = `Texte ${key} `;
  state.messages.push({
    ...state.messages[0], id: 'long', text: prefix + 'x'.repeat(105041 - prefix.length),
    attachments: [{ kind: 'file', ref: '/dossier-fictif/piece-fictive.pdf', title: 'Pièce fictive jointe' }],
  });
  assert.equal(state.messages.at(-1)!.text.length, 105041);
  state.orchestrator.heldUpdates = [{ type: 'thread_reply', trust: 'relay', at: '2026-01-05T11:00:00.000Z', text: 'Mise à jour ' + key }];
  state.schedules = [{ id: 'programme-fictif', kind: 'once', text: 'Relance ' + key, at: '2026-01-06T09:00:00.000Z', cron: null, thread: null, lastFiredAt: null, nextRunAt: '2026-01-06T09:00:00.000Z', createdAt: '2026-01-05T11:00:00.000Z' }];
  const memory = { text: 'Mémoire fictive', revision: 1, updatedAt: null };
  const text = formatRecap(state, memory);
  assert.ok(text.length <= 16000, String(text.length));
  assert.ok(!text.includes(key));
  assert.ok(!text.includes('Pièce fictive jointe'));
  assert.ok(!text.includes('latestReply'));
  assert.match(text, /Mise à jour \[clé\]/);
  assert.match(text, /Relance \[clé\]/);
  assert.equal(text.split('You replace a recycled coordinator').length - 1, 1);
});

test('L03-récursion : un message de 105 041 unités se relit en entier par identifiant', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const key = (await f.state()).orchestrator.key;
  const prefix = `Texte ${key} `;
  const text = prefix + 'x'.repeat(105041 - prefix.length);
  assert.equal(text.length, 105041);
  const row = f.user(text);
  const { messages } = await f.call('read_messages_by_id', { message_ids: [row.id], full_bodies: true }) as { messages: Array<{ text: string; truncated: boolean }> };
  assert.equal(messages.length, 1);
  assert.equal(messages[0].truncated, false);
  assert.equal(messages[0].text, text.replaceAll(key, '[clé]'));
});

test('L03-continuité : chaque attente du récapitulatif se relit par son point de lecture', async ctx => {
  const f = fixture(ctx);
  f.user('Commence');
  await flush();
  const decided = await f.call('ask_decision', {
    question: 'Quelle option ?', options: [{ label: 'A', consequence: 'Rapide' }, { label: 'B', consequence: 'Lent' }], recommended: 0,
  }) as { decision_id: string };
  const scheduled = await f.call('send_later', { text: 'Relancer', at: '2026-01-06T09:00:00+01:00' }) as { schedule_id: string };
  const blocked = await f.start('Analyser', { folder: path.join(os.tmpdir(), 'dossier-fictif-continuite') });
  await f.call('set_thread_reminder', { thread_id: blocked.id, days: 2 });
  await f.call('no_reply_needed', { reason: 'holding_updates' });
  const card = (await f.state()).messages.find(m => m.folderRequest)!;
  f.service.recycle(f.root);
  f.turns[0].end();
  await flush();
  f.user('Suite');
  await flush();
  const recap = f.turns.at(-1)!.content;
  assert.match(recap, new RegExp(`"decisions":\\{"count":1,"items":\\[\\{"id":"${decided.decision_id}"`));
  assert.match(recap, new RegExp(`"schedules":\\{"count":1,"items":\\[\\{"id":"${scheduled.schedule_id}"`));
  assert.match(recap, new RegExp(`"authorizations":\\{"count":1,"items":\\[\\{"id":"${card.id}"`));
  assert.match(recap, new RegExp(`"reminders":\\{"count":1,"items":\\[\\{"thread_id":"${blocked.id}"`));
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  await f.tick(3000);
  const key = (await restarted.state(f.root)).orchestrator.key;
  const read = async (kind: string) => ((await restarted.call(f.root, key, 'read_pending', { kind })) as unknown as { items: Array<{ id: string }> }).items.map(item => item.id);
  assert.deepEqual(await read('decisions'), [decided.decision_id]);
  assert.deepEqual(await read('schedules'), [scheduled.schedule_id]);
  assert.deepEqual(await read('authorizations'), [card.id]);
  assert.ok((await read('updates')).length >= 1);
  const threads = (await restarted.call(f.root, key, 'list_threads') as { threads: Array<{ thread_id: string; state: string; reminder_at: string | null }> }).threads;
  assert.notEqual(threads.find(thread => thread.thread_id === blocked.id)!.reminder_at, null);
});

test('rename_thread refuse les titres trop longs ou sur plusieurs lignes et renvoie le résumé du fil', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  const a = await f.start('Fil A');
  const rename = (title: string) => f.service.call(f.root, a.key, 'rename_thread', { title });
  const title = 'A'.repeat(80);
  const result = await rename(title) as { thread_id: string; title: string; folder: string; state: string };
  assert.equal(result.thread_id, a.id);
  assert.equal(result.title, title);
  assert.ok(result.folder);
  assert.ok(result.state);
  for (const invalid of ['A'.repeat(81), 'Fil\nA', 'Fil A\r']) {
    await assert.rejects(rename(invalid), { code: 400 });
  }
  assert.equal((await f.state()).threads[0].title, title);
});

test('L06-droits : une clé de fil ne rappelle, ne renomme ni ne résout qu’à son propre fil', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  const a = await f.start('Fil A');
  const b = await f.start('Fil B');
  const reminderOf = async (id: string) => (await f.state()).threads.find(thread => thread.id === id)!.reminderAt;
  await f.service.call(f.root, b.key, 'set_thread_reminder', { days: 2 });
  const previous = await reminderOf(b.id);
  for (const thread_id of [a.id, b.id]) {
    await assert.rejects(f.service.call(f.root, a.key, 'set_thread_reminder', { days: 3, thread_id }), { code: 400 });
  }
  assert.equal(await reminderOf(b.id), previous);
  assert.equal(await reminderOf(a.id), null);
  await f.service.call(f.root, a.key, 'set_thread_reminder', { days: 30 });
  const first = await reminderOf(a.id);
  const replacement = await f.service.call(f.root, a.key, 'set_thread_reminder', { days: 3 });
  assert.notEqual(await reminderOf(a.id), first);
  assert.deepEqual(replacement, { thread_id: a.id, reminder_at: await reminderOf(a.id) });
  assert.deepEqual(await f.service.call(f.root, a.key, 'set_thread_reminder', { days: 0 }), { thread_id: a.id, reminder_at: null });
  assert.equal(await reminderOf(a.id), null);
  await assert.rejects(f.service.call(f.root, a.key, 'set_thread_reminder', { days: 31 }));
  await f.service.call(f.root, a.key, 'rename_thread', { title: 'Fil A renommé' });
  await assert.rejects(f.service.call(f.root, a.key, 'rename_thread', { title: 'Refusé', thread_id: b.id }));
  assert.deepEqual((await f.state()).threads.map(thread => thread.title), ['Fil A renommé', 'Fil B']);
  await f.service.call(f.root, a.key, 'set_thread_resolved', { resolved: true });
  await assert.rejects(f.service.call(f.root, a.key, 'set_thread_resolved', { resolved: true, thread_id: b.id }));
  assert.deepEqual((await f.state()).threads.map(thread => thread.resolved), [true, false]);
  await assert.rejects(f.service.call(f.root, a.key, 'switch_model', { thread_id: b.id, model: 'modèle-fictif' }), { code: 403 });
});

test('L06-carte : la checklist se remplace, se relit après redémarrage et ne produit aucun message', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  const t = await f.start('Fil carte');
  const other = await f.start('Fil ancien');
  const before = await f.state();
  await f.service.call(f.root, t.key, 'update_progress_checklist', { text: 'Plan\n✓ Lire\n✱ Rédiger' });
  await assert.rejects(f.service.call(f.root, t.key, 'update_progress_checklist', { text: 'Plan', start_new: true }), {
    code: 400, message: /Unrecognized key.*start_new/,
  });
  await f.service.call(f.root, t.key, 'update_progress_checklist', { text: 'Plan\n✓ Lire\n✓ Rédiger' });
  const after = await f.state();
  assert.equal(after.threads.find(thread => thread.id === t.id)!.checklist?.text, 'Plan\n✓ Lire\n✓ Rédiger');
  assert.equal(after.threads.find(thread => thread.id === other.id)!.checklist, undefined);
  assert.equal(after.messages.length, before.messages.length);
  assert.equal(after.orchestrator.pending.length, before.orchestrator.pending.length);
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  const reloaded = await restarted.state(f.root);
  assert.equal(reloaded.threads.find(thread => thread.id === t.id)!.checklist?.text, 'Plan\n✓ Lire\n✓ Rédiger');
  assert.equal(reloaded.threads.find(thread => thread.id === other.id)!.checklist, undefined);
});

test('L06-fin : fin silencieuse, résolution, réouverture et reprise après interruption gardent le relais voulu', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  const t = await f.start('Fil fin');
  const turnOf = (session: string | null) => f.turns.filter(turn => turn.session === session).at(-1)!;
  const answerRelayed = (session: string | null) => f.turns.some(turn => turn.content.includes('Réponse de ' + session));
  await f.service.call(f.root, t.key, 'set_thread_reminder', { days: 2 });
  await f.service.call(f.root, t.key, 'set_thread_reminder', { days: 0 });
  await f.service.call(f.root, t.key, 'no_reply_needed', { reason: 'nothing_to_add' });
  turnOf(t.sessionId).end();
  await flush();
  let state = await f.state();
  assert.equal(state.threads[0].reminderAt, null);
  assert.equal(state.threads[0].replies.length, 0);
  assert.equal(state.threads[0].state, 'review_ready');
  assert.equal(answerRelayed(t.sessionId), false);

  const livrable = await f.start('Fil livrable');
  writeFileSync(path.join(f.root, 'note-fictive.md'), '');
  await f.service.call(f.root, livrable.key, 'reply', { text: 'Livrable', attached_outputs: [{ kind: 'file', ref: 'note-fictive.md' }] });
  await f.service.call(f.root, livrable.key, 'no_reply_needed', { reason: 'nothing_to_add' });
  turnOf(livrable.sessionId).end();
  await flush();
  state = await f.state();
  assert.deepEqual(state.threads[1].replies.map(reply => reply.text), ['Livrable']);
  assert.equal(state.deliverables.filter(deliverable => deliverable.ref === 'note-fictive.md').length, 1);

  await f.call('message_thread', { thread_id: t.id, text: 'Suite' });
  await flush();
  await f.service.call(f.root, t.key, 'set_thread_resolved', { resolved: true });
  await f.service.call(f.root, t.key, 'reply', { text: 'Fini' });
  turnOf(t.sessionId).end();
  await flush();
  state = await f.state();
  assert.equal(state.threads[0].state, 'done');
  assert.deepEqual(state.threads[0].replies.map(reply => reply.text), ['Fini']);
  assert.ok(state.orchestrator.pending.some(event => event.type === 'thread_reply' && event.text === 'Fini'));

  await f.call('message_thread', { thread_id: t.id, text: 'Encore' });
  await flush();
  await f.service.call(f.root, t.key, 'set_thread_resolved', { resolved: false });
  await f.service.call(f.root, t.key, 'reply', { text: 'Reprise' });
  turnOf(t.sessionId).end();
  await flush();
  assert.equal((await f.state()).threads[0].state, 'review_ready');

  await f.call('message_thread', { thread_id: t.id, text: 'Silence' });
  await flush();
  await f.service.call(f.root, t.key, 'no_reply_needed', { reason: 'asked_to_be_quiet' });
  f.service.stop();
  f.processing.clear();
  const restarted = createOrchestratorService(f.deps);
  restarted.start();
  ctx.after(() => restarted.stop());
  await f.tick(3000);
  const retried = turnOf(t.sessionId);
  assert.match(retried.content, /Silence/);
  retried.end();
  await flush();
  const reloaded = await restarted.state(f.root);
  assert.deepEqual(reloaded.threads[0].replies.map(reply => reply.text), ['Fini', 'Reprise']);
  assert.equal(answerRelayed(t.sessionId), false);
});

test('L06-présence : après 31 minutes d’absence, le modèle reçoit la présence et le compte des réponses du fil', async ctx => {
  const f = fixture(ctx);
  f.user('Démarre');
  await flush();
  await f.tick(31 * 60000);
  const t = await f.start('Fil présence');
  const turnOf = () => f.turns.filter(turn => turn.session === t.sessionId).at(-1)!;
  assert.match(turnOf().content, /the user last wrote 31 min ago; 0 reply\(ies\) from this thread since then/);
  assert.match(turnOf().content, /under 80 words, unless the user asked a question/);
  await f.service.call(f.root, t.key, 'reply', { text: 'Première réponse' });
  turnOf().end();
  await flush();
  await f.call('message_thread', { thread_id: t.id, text: 'Suite' });
  await flush();
  assert.match(turnOf().content, /<presence>the user last wrote 31 min ago; 1 reply\(ies\) from this thread since then<\/presence>/);
  await f.service.call(f.root, t.key, 'reply', { text: 'Deuxième réponse' });
  turnOf().end();
  await flush();
  await f.call('message_thread', { thread_id: t.id, text: 'Troisième' });
  await flush();
  assert.match(turnOf().content, /<presence>the user last wrote 31 min ago; 2 reply\(ies\) from this thread since then<\/presence>\n<note from="coordinator">Troisième<\/note>/);
  assert.equal((await f.state()).threads[0].replies.length, 2);
});

test('L07-parcours : la mémoire par sujet se lit et s’écrit depuis un fil, survit au recyclage et garde les autres sujets à l’édition du panneau', async ctx => {
  const f = fixture(ctx);
  f.user('Mémoire fictive');
  await flush();
  await f.call('update_memory', { subject: 'fiscal', revision: 0, text: 'Régime fictif' });
  await f.call('update_memory', { revision: 0, text: 'Général fictif' });
  const thread = await f.start('Fil contrat');
  await f.service.call(f.root, thread.key, 'write_memory', { subject: 'contrat', text: 'Contrat fictif', revision: 0 });
  await assert.rejects(f.service.call(f.root, thread.key, 'write_memory', { subject: 'contrat', text: 'Écrasement', revision: 0 }), { code: 400 });
  assert.equal((await f.service.call(f.root, thread.key, 'read_memory', { subject: 'contrat' }) as { text: string }).text, 'Contrat fictif');
  f.service.recycle(f.root);
  const fiscal = await f.call('read_memory', { subject: 'fiscal' }) as unknown as { text: string; subjects: { total: number; names: string[] } };
  assert.equal(fiscal.text, 'Régime fictif');
  assert.deepEqual(fiscal.subjects, { total: 2, names: ['contrat', 'fiscal'] });
  f.service.updateMemory(f.root, 'Général modifié', 1);
  assert.equal((await f.call('read_memory') as { text: string }).text, 'Général modifié');
  assert.equal((await f.call('read_memory', { subject: 'fiscal' }) as { text: string }).text, 'Régime fictif');
  assert.equal((await f.call('read_memory', { subject: 'contrat' }) as { text: string }).text, 'Contrat fictif');
});
