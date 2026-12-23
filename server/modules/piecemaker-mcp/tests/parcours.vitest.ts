import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createOrchestratorService } from '@/modules/piecemaker-orchestrateur/index.js';
import type { OrchestratorDependencies, TurnResult } from '@/modules/piecemaker-orchestrateur/index.js';

import { createDispatchSession, createUnifiedServer } from '../index.js';
import type { ExecutionProfile, UnifiedServer, UnifiedServerMode } from '../index.js';

const mockScript = fileURLToPath(new URL('./fake-legal-server.mjs', import.meta.url));
const legifranceDir = fileURLToPath(new URL('../../../piecemaker/vendor/mcp/legifrance', import.meta.url));

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const { createUnifiedMcpRuntime } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/unified-mcp-runtime.js')).href) as {
  createUnifiedMcpRuntime(options: { authority: unknown; applicationRoot?: string }): {
    startFacade(launch: Record<string, unknown>): { ok: true; facade: UnifiedServer } | { ok: false };
  };
};

type FacadeTool = { name: string; annotations?: { readOnlyHint?: boolean } };
type FacadeCall = { isError: boolean; text: string };

const roots: string[] = [];
const services: Array<{ stop(): void }> = [];
const restores: Array<() => void> = [];
const envSaves: Array<() => void> = [];
let savedEnv: Record<string, string | undefined> | null = null;

afterEach(() => {
  vi.restoreAllMocks();
  for (const restore of restores.splice(0)) restore();
  for (const save of envSaves.splice(0)) save();
  for (const service of services.splice(0)) service.stop();
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function newCaseRoot(prefix = 'piecebridge-parcours-'): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  roots.push(root);
  return root;
}

function useEnv(values: Record<string, string>) {
  savedEnv ??= {};
  for (const [key, value] of Object.entries(values)) {
    if (!(key in savedEnv)) savedEnv[key] = process.env[key];
    process.env[key] = value;
  }
  envSaves.push(() => {
    for (const key of Object.keys(values)) {
      if (savedEnv && savedEnv[key] === undefined) delete process.env[key];
      else if (savedEnv) process.env[key] = savedEnv[key];
    }
  });
}

const firstText = (result: { content: readonly unknown[] }) => {
  for (const block of result.content) {
    const text = (block as { text?: unknown }).text;
    if (typeof text === 'string') return text;
  }
  return '';
};

async function openServer(unified: UnifiedServer) {
  const client = new Client({ name: 'client-fictif', version: '0.1.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([unified.server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    async tools(): Promise<FacadeTool[]> {
      return (await client.listTools()).tools as FacadeTool[];
    },
    async call(name: string, args: Record<string, unknown>): Promise<FacadeCall> {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: readonly unknown[] };
      return { isError: result.isError === true, text: firstText(result) };
    },
    async close() {
      await client.close();
      await unified.close();
    },
  };
}

async function openFacade(options: {
  profile: ExecutionProfile;
  mode?: UnifiedServerMode;
  caseRoot: string;
  legalServerScript?: string;
}) {
  return openServer(createUnifiedServer({
    mode: options.mode,
    context: {
      profile: options.profile,
      caseRoot: options.caseRoot,
      ...(options.legalServerScript ? { legalServerScript: options.legalServerScript } : {}),
    },
  }));
}

async function callJson(facade: Awaited<ReturnType<typeof openFacade>>, name: string, args: Record<string, unknown>) {
  const call = await facade.call(name, args);
  expect(call.isError).toBe(false);
  return JSON.parse(call.text) as Record<string, unknown>;
}

type PendingTurn = { end: (result?: TurnResult) => void };
const finishedTurn: TurnResult = { started: true, error: null };
const pendingTurn = (resolve: (value: TurnResult) => void): PendingTurn => ({ end: result => resolve(result ?? finishedTurn) });
const flush = () => new Promise<void>(resolve => setImmediate(resolve));

function orchestrateurFixture() {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-orchestrateur-')));
  roots.push(base);
  const coordinatorTurns: PendingTurn[] = [];
  const threadTurns: PendingTurn[] = [];
  const deps: OrchestratorDependencies = {
    now: () => new Date(),
    providers: async () => [{ provider: 'claude', authenticated: true, installed: true }],
    openSession: () => 'session-fictive',
    runTurn: (_sessionId, _userId, _content, turnOptions) => new Promise(resolve => {
      (turnOptions.unifiedSession?.profile === 'coordinateur' ? coordinatorTurns : threadTurns).push(pendingTurn(resolve));
    }),
    previousPostIds: async () => new Set<string>(),
    chatChanged() {},
    changeChatProvider() {},
    contextRatio: async () => null,
    sessionModel: () => null,
    modelCatalog: async () => ({ DEFAULT: 'modele-fictif', OPTIONS: [] }),
    permissions: async () => ({ allowedTools: [], disallowedTools: [] }),
    lastAnswer: async () => 'Réponse fictive',
    history: async () => [],
    pending: () => [],
    resolve() {},
    wasAborted: () => false,
    isProcessing: () => false,
    abort: async () => true,
    notify() {},
    artifacts: () => [],
    connectors: () => [],
    approvedFolders: () => [base],
  };
  const service = createOrchestratorService(deps);
  service.start();
  services.push(service);
  const coordinatorKey = async () => (await service.state(base)).orchestrator.key;
  const wake = async (text = 'Demande fictive') => {
    service.postUserMessage(base, text, 1);
    for (let index = 0; index < 4; index++) await flush();
  };
  const startThread = async () => {
    const thread = await service.call(base, await coordinatorKey(), 'start_thread', {
      title: 'Fil Exemple', instructions: 'Travail fictif.', ack_project: 'Carte fictive du fil.', ack_thread: 'Ouverture fictive du fil.',
    }) as { thread_id: string };
    await flush();
    await flush();
    const state = await service.state(base);
    return { id: thread.thread_id, key: state.threads.at(-1)!.key };
  };
  return { base, service, coordinatorTurns, threadTurns, coordinatorKey, wake, startThread };
}

function unifiedRuntime(service: ReturnType<typeof createOrchestratorService>) {
  return createUnifiedMcpRuntime({ authority: service, applicationRoot: process.cwd() });
}

function mockLoopback(service: ReturnType<typeof createOrchestratorService>, caseRoot: string) {
  const previousPort = process.env.PIECEMAKER_APP_PORT;
  process.env.PIECEMAKER_APP_PORT = '39999';
  restores.push(() => {
    if (previousPort === undefined) delete process.env.PIECEMAKER_APP_PORT;
    else process.env.PIECEMAKER_APP_PORT = previousPort;
  });
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as { root: string; session_key: string; tool: string; args: Record<string, unknown> };
    try {
      const result = await service.call(caseRoot, body.session_key, body.tool, body.args);
      return new Response(JSON.stringify(result), { status: 200 });
    } catch (error) {
      const code = typeof (error as { code?: unknown }).code === 'number' ? (error as { code: number }).code : 500;
      return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Erreur fictive.' }), { status: code });
    }
  });
}

function checkRealPython(): { available: true } | { available: false; reason: string } {
  const home = process.env.PIECEMAKER_HOME ?? path.join(os.homedir(), '.piecemaker');
  let config: { pythonPath?: unknown; pythonRuntime?: { kind?: unknown } } = {};
  try {
    config = JSON.parse(fs.readFileSync(path.join(home, 'config.json'), 'utf8'));
  } catch {}
  if (typeof config.pythonPath === 'string' && fs.existsSync(config.pythonPath) && config.pythonRuntime?.kind === 'shared') {
    const probe = spawnSync(config.pythonPath, ['-c', 'import requests, dotenv, truststore'], { timeout: 30_000 });
    return probe.status === 0
      ? { available: true }
      : { available: false, reason: `environnement Python partagé sans les dépendances du serveur (sortie ${String(probe.status)})` };
  }
  const venv = path.join(home, 'mcp-legifrance', '.venv');
  const venvPython = path.join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  try {
    if (!fs.existsSync(venvPython)) return { available: false, reason: 'venv Légifrance absent : le démarrage installerait des paquets' };
    const stamp = fs.readFileSync(path.join(venv, '.requirements.sha256'), 'utf8').trim();
    const digest = createHash('sha256').update(fs.readFileSync(path.join(legifranceDir, 'requirements.txt'))).digest('hex');
    return stamp === digest
      ? { available: true }
      : { available: false, reason: 'venv Légifrance périmé : le démarrage réinstallerait des paquets' };
  } catch {
    return { available: false, reason: 'environnement Python Légifrance non vérifiable' };
  }
}

describe('parcours de bout en bout sur un dossier fictif', () => {
  it('permet recherche d’opération, lecture, écriture contrôlée et consultation juridique', async () => {
    const root = newCaseRoot();
    const page = path.join(root, 'page.html');
    fs.writeFileSync(page, '<!doctype html><title>Dossier Exemple</title><p>Version fictive</p>');
    useEnv({ FAKE_LEGAL_MODE: 'serve' });
    const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: root, legalServerScript: mockScript });
    try {
      const search = await callJson(facade, 'pm_search', { query: 'artifact' }) as { results: Array<{ id: string }> };
      expect(search.results.some(result => result.id === 'artifacts.Artifact.publish')).toBe(true);
      expect(search.results.some(result => result.id.startsWith('project.'))).toBe(false);

      const described = await callJson(facade, 'pm_describe', { operations: ['artifacts.Artifact.publish'] }) as {
        operations: Array<Record<string, unknown>>;
      };
      expect(described.operations[0]).toMatchObject({ operation: 'artifacts.Artifact.publish', disponible: true, classification: 'action' });
      expect(Object.keys(described.operations[0])).toContain('inputSchema');

      const listing = await facade.call('pm_read', { operation: 'features.Feature.list', args: {} });
      expect(listing.isError).toBe(false);
      expect(listing.text).toContain('"name": "case"');

      const connection = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(connection.isError).toBe(true);
      expect(connection.text).toContain('The PISTE connection is not set up or the tool was removed.');
      expect(connection.text).toContain('legal.connexion');

      const connected = await facade.call('pm_act', { operation: 'legal.connexion', args: { etape: 'client_id' } });
      expect(connected.isError).toBe(false);
      const article = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(article.isError).toBe(false);
      expect(article.text).toContain('Résultat fictif de consulter_article');

      const unread = await facade.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { url: 'piecemaker://artifact/fictif', file_path: page } });
      expect(unread.isError).toBe(true);

      const published = await facade.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { file_path: page } });
      expect(published.isError).toBe(false);
      const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(published.text)?.[0];
      expect(url).toBeTruthy();

      const refusedRead = await facade.call('pm_read', { operation: 'artifacts.Artifact.publish', args: { url, file_path: page } });
      expect(refusedRead.isError).toBe(true);
      expect(refusedRead.text).toContain('pm_act');

      const read = await facade.call('pm_read', { operation: 'artifacts.Artifact.read', args: { url } });
      expect(read.isError).toBe(false);

      const dataSet = await facade.call('pm_act', {
        operation: 'artifacts.ArtifactData.set',
        args: { url, collection: 'suivi', doc_id: 'conclusions', data: { etat: 'brouillon' } },
      });
      expect(dataSet.isError).toBe(false);
      const dataGet = await facade.call('pm_read', { operation: 'artifacts.ArtifactData.get', args: { url, collection: 'suivi', doc_id: 'conclusions' } });
      expect(dataGet.text).toContain('brouillon');
      const dataConflict = await facade.call('pm_act', {
        operation: 'artifacts.ArtifactData.set',
        args: { url, collection: 'suivi', doc_id: 'conclusions', data: { etat: 'definitif' }, if_version: 999 },
      });
      expect(dataConflict.isError).toBe(true);
      expect(dataConflict.text).toContain('is at version 1, not 999');

      fs.writeFileSync(page, '<!doctype html><title>Dossier Exemple</title><p>Version fictive deux</p>');
      const republished = await facade.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { url, file_path: page } });
      expect(republished.isError).toBe(false);
      expect(republished.text).toContain('version 2 of 2');
    } finally {
      await facade.close();
    }
  });

  it('garde deux sessions simultanées isolées, notamment pour seen', async () => {
    const root = newCaseRoot();
    const page = path.join(root, 'page.html');
    const html = (version: number) => `<!doctype html><title>Dossier Exemple</title><p>Version ${version}</p>`;
    fs.writeFileSync(page, html(1));
    const sessionA = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: root });
    const sessionB = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: root });
    try {
      const published = await sessionA.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { file_path: page } });
      expect(published.isError).toBe(false);
      const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(published.text)?.[0];
      expect(url).toBeTruthy();
      const readA = await sessionA.call('pm_read', { operation: 'artifacts.Artifact.read', args: { url } });
      expect(readA.isError).toBe(false);

      const stranger = await sessionB.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { url, file_path: page } });
      expect(stranger.isError).toBe(true);
      expect(stranger.text).toContain('was not read or published in this session');

      const readB = await sessionB.call('pm_read', { operation: 'artifacts.Artifact.read', args: { url } });
      expect(readB.isError).toBe(false);
      fs.writeFileSync(page, html(2));
      const accepted = await sessionB.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { url, file_path: page } });
      expect(accepted.isError).toBe(false);
      expect(accepted.text).toContain('version 2 of 2');

      const stale = await sessionA.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { url, file_path: page } });
      expect(stale.isError).toBe(true);
      expect(stale.text).toContain('changed since you read it');

      await sessionA.call('pm_read', { operation: 'artifacts.Artifact.read', args: { url } });
      const recovered = await sessionA.call('pm_act', { operation: 'artifacts.Artifact.publish', args: { url, file_path: page } });
      expect(recovered.isError).toBe(false);
      expect(recovered.text).toContain('version 3 of 3');
    } finally {
      await Promise.all([sessionA.close(), sessionB.close()]);
    }
  });
});

describe('parcours fil et coordinateur vérifiés', () => {
  it('un fil utilise ses dix opérations sans administrer les autres fils', async () => {
    const fixture = orchestrateurFixture();
    await fixture.wake();
    const thread = await fixture.startThread();
    const other = await fixture.startThread();
    const unified = unifiedRuntime(fixture.service);
    const launched = unified.startFacade({ caseRoot: fixture.base, profile: 'fil', sessionKey: thread.key, mode: 'compact' });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;
    mockLoopback(fixture.service, fixture.base);
    const facade = await openServer(launched.facade);
    const key = thread.key;
    try {
      const search = await callJson(facade, 'pm_search', { query: 'thread' }) as { results: Array<{ id: string }>; next_cursor: string | null };
      expect(search.results.length).toBeGreaterThan(0);
      for (const result of search.results) expect(result.id.startsWith('project.')).toBe(false);

      const described = await callJson(facade, 'pm_describe', {
        operations: ['thread.reply', 'thread.set_thread_resolved', 'project.start_thread'],
      }) as { operations: Array<{ operation: string; disponible: boolean }> };
      expect(described.operations.map(operation => ({ operation: operation.operation, disponible: operation.disponible }))).toEqual([
        { operation: 'thread.reply', disponible: true },
        { operation: 'thread.set_thread_resolved', disponible: true },
        { operation: 'project.start_thread', disponible: false },
      ]);

      const memory = await facade.call('pm_read', { operation: 'thread.read_memory', args: { session_key: key, subject: 'delais' } });
      expect(memory.isError).toBe(false);
      const revision = (JSON.parse(memory.text) as { revision: number }).revision;

      const written = await facade.call('pm_act', { operation: 'thread.write_memory', args: { session_key: key, subject: 'delais', text: 'Délais fictifs du fil Exemple.', revision } });
      expect(written.isError).toBe(false);
      const messaged = await facade.call('pm_act', { operation: 'thread.message_orchestrator', args: { session_key: key, text: 'Message fictif vers l’orchestrateur.' } });
      expect(messaged.isError).toBe(false);
      const checklist = await facade.call('pm_act', { operation: 'thread.update_progress_checklist', args: { session_key: key, text: 'Suivi fictif\n✱ Étape fictive en cours' } });
      expect(checklist.isError).toBe(false);
      const decision = await facade.call('pm_act', {
        operation: 'thread.ask_decision',
        args: {
          session_key: key,
          question: 'Question fictive pour l’avocat.',
          options: [
            { label: 'Choix fictif un', consequence: 'Conséquence fictive une.' },
            { label: 'Choix fictif deux', consequence: 'Conséquence fictive deux.' },
          ],
          recommended: 0,
        },
      });
      expect(decision.isError).toBe(false);
      expect((JSON.parse(decision.text) as { decision_id: string }).decision_id).toBeTruthy();
      for (const [title, reason] of [['A'.repeat(400), 'must be at most 80 characters'], ['Fil\nA', 'must be one line']]) {
        const refused = await facade.call('pm_act', { operation: 'thread.rename_thread', args: { session_key: key, title } });
        expect(refused.isError).toBe(true);
        expect(refused.text).toBe(`Invalid arguments. title: ${reason}.`);
      }
      const renamed = await facade.call('pm_act', { operation: 'thread.rename_thread', args: { session_key: key, title: 'Fil Exemple renommé' } });
      expect(renamed.isError).toBe(false);
      const reminder = await facade.call('pm_act', { operation: 'thread.set_thread_reminder', args: { session_key: key, days: 2 } });
      expect(reminder.isError).toBe(false);
      expect((JSON.parse(reminder.text) as { reminder_at: string | null }).reminder_at).toBeTruthy();

      const otherReminder = await facade.call('pm_act', { operation: 'thread.set_thread_reminder', args: { session_key: key, days: 3, thread_id: other.id } });
      expect(otherReminder.isError).toBe(true);
      expect(otherReminder.text).toContain('Unknown parameter: thread_id. Parameters:');

      const reply = await facade.call('pm_act', { operation: 'thread.reply', args: { session_key: key, text: 'Réponse fictive du fil.' } });
      expect(reply.isError).toBe(false);
      const silent = await facade.call('pm_act', { operation: 'thread.no_reply_needed', args: { session_key: key, reason: 'nothing_to_add' } });
      expect(silent.isError).toBe(false);
      const resolved = await facade.call('pm_act', { operation: 'thread.set_thread_resolved', args: { session_key: key, resolved: true } });
      expect(resolved.isError).toBe(false);

      const admin = await facade.call('pm_act', {
        operation: 'project.start_thread',
        args: { session_key: key, title: 'Fil interdit', instructions: 'Administration fictive.', ack_project: 'Fictif.', ack_thread: 'Fictif.' },
      });
      expect(admin.isError).toBe(true);
      expect(admin.text).toContain('profile_forbidden');

      const unknownKey = await facade.call('pm_read', { operation: 'thread.read_memory', args: { session_key: 'cle-inventee-fictive' } });
      expect(unknownKey.isError).toBe(true);
      expect(unknownKey.text).toMatch(/session key/);
    } finally {
      await facade.close();
    }
  });

  it('un coordinateur délègue sans obtenir les outils de production du dossier', async () => {
    const fixture = orchestrateurFixture();
    await fixture.wake();
    const key = await fixture.coordinatorKey();
    const unified = unifiedRuntime(fixture.service);
    const launched = unified.startFacade({ caseRoot: fixture.base, profile: 'coordinateur', sessionKey: key, mode: 'compact' });
    expect(launched.ok).toBe(true);
    if (!launched.ok) return;
    mockLoopback(fixture.service, fixture.base);
    const facade = await openServer(launched.facade);
    try {
      const search = await callJson(facade, 'pm_search', { query: 'artifact' }) as { results: Array<{ id: string }> };
      expect(search.results.some(result => result.id.startsWith('artifacts.') || result.id.startsWith('features.'))).toBe(false);

      const described = await callJson(facade, 'pm_describe', { operations: ['artifacts.Artifact.publish', 'features.Feature.list', 'project.start_thread'] }) as {
        operations: Array<{ operation: string; disponible: boolean }>;
      };
      expect(described.operations.map(operation => ({ operation: operation.operation, disponible: operation.disponible }))).toEqual([
        { operation: 'artifacts.Artifact.publish', disponible: false },
        { operation: 'features.Feature.list', disponible: false },
        { operation: 'project.start_thread', disponible: true },
      ]);

      const production = await facade.call('pm_act', { operation: 'features.Feature.list', args: {} });
      expect(production.isError).toBe(true);
      expect(production.text).toContain('profile_forbidden');

      const memory = await facade.call('pm_read', { operation: 'project.read_memory', args: { session_key: key } });
      expect(memory.isError).toBe(false);

      const delegated = await facade.call('pm_act', {
        operation: 'project.start_thread',
        args: {
          session_key: key,
          title: 'Fil Exemple délégué',
          instructions: 'Travail délégué fictif.',
          ack_project: 'Carte fictive du fil délégué.',
          ack_thread: 'Ouverture fictive du fil délégué.',
        },
      });
      expect(delegated.isError).toBe(false);
      expect((JSON.parse(delegated.text) as { thread_id: string }).thread_id).toBeTruthy();

      const native = await openFacade({ profile: 'coordinateur', mode: 'native', caseRoot: fixture.base });
      try {
        const names = (await native.tools()).map(tool => tool.name);
        expect(names).toContain('project.start_thread');
        expect(names).toContain('legal.consulter_article');
        expect(names.some(name => name.startsWith('features.') || name.startsWith('artifacts.') || name.startsWith('thread.'))).toBe(false);
      } finally {
        await native.close();
      }
    } finally {
      await facade.close();
    }
  });
});

describe('parcours dégradés', () => {
  it('reste utilisable sans PISTE : lecteurs visibles, parcours de connexion, autres outils intacts', async () => {
    useEnv({ FAKE_LEGAL_MODE: 'serve' });
    const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: newCaseRoot(), legalServerScript: mockScript });
    try {
      const names = (await facade.tools()).map(tool => tool.name);
      expect(names).toContain('consulter_article');
      expect(names).toContain('consulter_decision');

      const refused = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(refused.isError).toBe(true);
      expect(refused.text).toContain('The PISTE connection is not set up or the tool was removed.');
      expect(refused.text).toContain('legal.connexion');

      const listing = await facade.call('pm_read', { operation: 'features.Feature.list', args: {} });
      expect(listing.isError).toBe(false);
      expect(listing.text).toContain('"name": "case"');

      const connected = await facade.call('pm_act', { operation: 'legal.connexion', args: { etape: 'client_id' } });
      expect(connected.isError).toBe(false);
      const article = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(article.isError).toBe(false);
    } finally {
      await facade.close();
    }
  });

  it('reste utilisable quand Python est indisponible : erreur propre, outils non juridiques intacts', async () => {
    useEnv({ FAKE_LEGAL_MODE: 'exit' });
    const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: newCaseRoot(), legalServerScript: mockScript });
    try {
      const failed = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(failed.isError).toBe(true);
      expect(failed.text).toContain('Démarrage du moteur Légifrance impossible');

      const listing = await facade.call('pm_read', { operation: 'features.Feature.list', args: {} });
      expect(listing.isError).toBe(false);
      expect(listing.text).toContain('"name": "case"');
    } finally {
      await facade.close();
    }
  });

  it('annulation : fermeture sans rejeu, puis session et moteur repartent proprement', async () => {
    const root = newCaseRoot();
    const pidFile = path.join(root, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'hang', FAKE_LEGAL_PIDFILE: pidFile });
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, legalServerScript: mockScript });
    try {
      const controller = new AbortController();
      const pending = session.call('act', 'legal.connexion', { etape: 'client_id' }, { signal: controller.signal });
      await vi.waitFor(() => expect(fs.readFileSync(pidFile, 'utf8').trim().split('\n').filter(Boolean)).toHaveLength(1), { timeout: 5000 });
      controller.abort();
      const cancelled = await pending;
      expect(cancelled.refused).toBe(false);
      if (!cancelled.refused) {
        expect(cancelled.result.isError).toBe(true);
        expect(firstText(cancelled.result)).toContain('annulation demandée');
        expect(firstText(cancelled.result)).toContain('n’est pas rejoué');
      }
      const pids = fs.readFileSync(pidFile, 'utf8').trim().split('\n').filter(Boolean).map(Number);
      expect(pids).toHaveLength(1);

      const listing = await session.call('read', 'features.Feature.list', {});
      expect(listing.refused).toBe(false);
      if (!listing.refused) expect(listing.result.isError).not.toBe(true);

      process.env.FAKE_LEGAL_MODE = 'serve';
      const retried = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(retried).toMatchObject({ refused: true, reason: 'tool_unavailable' });
      expect(fs.readFileSync(pidFile, 'utf8').trim().split('\n')).toHaveLength(2);
    } finally {
      await session.close();
    }
  });
});

describe('consultation juridique réelle', () => {
  const availability = checkRealPython();
  if (!availability.available) console.warn(`Parcours juridique réel ignoré : ${availability.reason}.`);

  (availability.available ? it : it.skip)('sans PISTE, le moteur réel renvoie le parcours de connexion et le dossier reste utilisable', async () => {
    const root = newCaseRoot('piecebridge-parcours-reel-');
    const envFile = path.join(root, 'legifrance.env');
    fs.writeFileSync(envFile, '');
    useEnv({ LEGIFRANCE_ENV_FILE: envFile, LEGIFRANCE_CLIENT_ID_PLUGIN: '', LEGIFRANCE_CLIENT_ID: '', LEGIFRANCE_CLIENT_SECRET_PLUGIN: '', LEGIFRANCE_CLIENT_SECRET: '' });
    const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: path.join(root, 'dossier') });
    try {
      const refused = await facade.call('consulter_article', { article_id: 'LEGIARTI000000000000' });
      expect(refused.isError).toBe(true);
      expect(refused.text).toContain('The PISTE connection is not set up or the tool was removed.');
      expect(refused.text).toContain('legal.connexion');

      const listing = await facade.call('pm_read', { operation: 'features.Feature.list', args: {} });
      expect(listing.isError).toBe(false);
      expect(listing.text).toContain('"name": "case"');
    } finally {
      await facade.close();
    }
  }, 120_000);
});
