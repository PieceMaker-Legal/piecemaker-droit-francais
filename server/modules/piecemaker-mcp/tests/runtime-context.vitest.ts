import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createOrchestratorService } from '@/modules/piecemaker-orchestrateur/index.js';
import type { OrchestratorDependencies, TurnResult } from '@/modules/piecemaker-orchestrateur/index.js';

import { createUnifiedServer, resolveUnifiedSession } from '../index.js';
import type { UnifiedServer, UnifiedSessionAuthority, UnifiedSessionRefusal } from '../index.js';

type UnifiedMcpContext = { caseRoot: string; profile: string; sessionKey: string | null; subagent: string | null; chat: string | null; turn: string | null };
type UnifiedMcpFacade =
  | { ok: true; facade: UnifiedServer; context: UnifiedMcpContext; dispatchContext: { caseRoot: string; profile: string; legalServerScript?: string } }
  | UnifiedSessionRefusal;
type UnifiedMcpServerDeclaration =
  | { ok: true; server: { transport: string; command: string; args: string[]; cwd: string; env: Record<string, string> } }
  | UnifiedSessionRefusal;
type UnifiedMcpRuntime = {
  legalServerScript: string;
  serverScript: string;
  startFacade(launch: Record<string, unknown>): UnifiedMcpFacade;
  serverDeclaration(launch: Record<string, unknown>): UnifiedMcpServerDeclaration;
};

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const { createUnifiedMcpRuntime } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/unified-mcp-runtime.js')).href) as {
  createUnifiedMcpRuntime: (options: { authority: UnifiedSessionAuthority; applicationRoot?: string }) => UnifiedMcpRuntime;
};

const applicationRoot = process.cwd();
const flush = () => new Promise<void>(resolve => setImmediate(resolve));

const roots: string[] = [];
const services: Array<{ stop(): void }> = [];
const restores: Array<() => void> = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const restore of restores.splice(0)) restore();
  for (const service of services.splice(0)) service.stop();
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

type PendingTurn = { end: (result?: TurnResult) => void };
const finishedTurn: TurnResult = { started: true, error: null };
const pendingTurn = (resolve: (value: TurnResult) => void): PendingTurn => ({ end: result => resolve(result ?? finishedTurn) });

function orchestrateurFixture(options: { central?: boolean } = {}) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-context-')));
  roots.push(base);
  const centralRoot = options.central ? path.join(base, 'PieceMaker Agent') : null;
  const dossiers: string[] = [];
  if (centralRoot) {
    for (const name of ['Dossier Dupont', 'Societe Exemple']) {
      const folder = path.join(base, name);
      fs.mkdirSync(folder);
      dossiers.push(folder);
    }
  }
  const coordinatorTurns: PendingTurn[] = [];
  const threadTurns: PendingTurn[] = [];
  const deps: OrchestratorDependencies = {
    ...(centralRoot ? { centralRoot } : {}),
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
    approvedFolders: () => (centralRoot ? dossiers : [base]),
  };
  const service = createOrchestratorService(deps);
  service.start();
  services.push(service);
  const project = centralRoot ?? base;
  const coordinatorKey = async () => (await service.state(project)).orchestrator.key;
  const wake = async (text = 'Demande fictive') => {
    service.postUserMessage(project, text, 1);
    for (let index = 0; index < 4; index++) await flush();
  };
  const startThread = async (folder?: string) => {
    const thread = await service.call(project, await coordinatorKey(), 'start_thread', {
      title: 'Fil fictif', instructions: 'Travail fictif.', ack_project: 'Projet fictif', ack_thread: 'Fil fictif', ...(folder ? { folder } : {}),
    }) as { thread_id: string };
    await flush();
    const state = await service.state(project);
    return { id: thread.thread_id, key: state.threads.at(-1)!.key, projectPath: state.threads.at(-1)!.projectPath };
  };
  return { base, project, centralRoot, dossiers, service, coordinatorTurns, threadTurns, coordinatorKey, wake, startThread };
}

function unifiedRuntime(service: ReturnType<typeof createOrchestratorService>): UnifiedMcpRuntime {
  return createUnifiedMcpRuntime({ authority: service, applicationRoot });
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

type FacadeTool = { name: string; annotations?: { readOnlyHint?: boolean } };

async function connectFacade(unified: UnifiedServer) {
  const client = new Client({ name: 'client-fictif', version: '0.1.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([unified.server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    async tools(): Promise<FacadeTool[]> {
      return (await client.listTools()).tools as FacadeTool[];
    },
    async call(name: string, args: Record<string, unknown>) {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: Array<{ type: string; text?: string }> };
      return {
        isError: result.isError === true,
        text: (result.content ?? []).filter(block => block.type === 'text').map(block => block.text ?? '').join('\n'),
      };
    },
    async close() {
      await client.close();
      await unified.close();
    },
  };
}

describe('contexte d’exécution du runtime unifié', () => {
  it('construit le contexte dossier, session et rôle propre à l’exécution, sans clé', async () => {
    const f = orchestrateurFixture();
    const unified = unifiedRuntime(f.service);
    const outcome = unified.startFacade({ caseRoot: f.base, profile: 'dossier', chat: 'chat-fictif', turn: 'tour-fictif' });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.context).toEqual({
      caseRoot: f.base,
      profile: 'dossier',
      sessionKey: null,
      subagent: null,
      chat: 'chat-fictif',
      turn: 'tour-fictif',
    });
    expect(outcome.dispatchContext).toMatchObject({ caseRoot: f.base, profile: 'dossier', chat: 'chat-fictif', turn: 'tour-fictif' });
    const legalServerScript = outcome.dispatchContext.legalServerScript ?? '';
    expect(legalServerScript).toMatch(/vendor[/\\]mcp[/\\]legifrance[/\\]server\.mjs$/);
    expect(fs.existsSync(legalServerScript)).toBe(true);
    await outcome.facade.close();
    expect(resolveUnifiedSession({ caseRoot: f.base, profile: 'inconnu' }, f.service)).toMatchObject({ ok: false, reason: 'unknown_role' });
    expect(resolveUnifiedSession({ caseRoot: 'dossier-relatif', profile: 'dossier' }, f.service)).toMatchObject({ ok: false, reason: 'missing_case_root' });
  });

  it('vérifie le profil coordinateur contre la clé vivante du service, jamais sur la seule demande du profil', async () => {
    const f = orchestrateurFixture();
    await f.wake();
    const unified = unifiedRuntime(f.service);
    const key = await f.coordinatorKey();
    const granted = unified.startFacade({ caseRoot: f.base, profile: 'coordinateur', sessionKey: key });
    expect(granted.ok).toBe(true);
    if (granted.ok) await granted.facade.close();
    expect(unified.startFacade({ caseRoot: f.base, profile: 'coordinateur' })).toMatchObject({ ok: false, reason: 'missing_session_key' });
    expect(unified.startFacade({ caseRoot: f.base, profile: 'coordinateur', sessionKey: key, subagent: 'research-maker' })).toMatchObject({ ok: false, reason: 'subagent_role' });
    const thread = await f.startThread();
    expect(unified.startFacade({ caseRoot: f.base, profile: 'coordinateur', sessionKey: thread.key })).toMatchObject({ ok: false, reason: 'role_mismatch' });
    f.coordinatorTurns[0].end({ started: true, error: null });
    await flush();
    await flush();
    expect(unified.startFacade({ caseRoot: f.base, profile: 'coordinateur', sessionKey: key })).toMatchObject({ ok: false, reason: 'inactive_session' });
    f.service.recycle(f.base);
    const recycled = await f.coordinatorKey();
    expect(recycled).not.toBe(key);
    expect(unified.startFacade({ caseRoot: f.base, profile: 'coordinateur', sessionKey: key })).toMatchObject({
      ok: false, reason: 'invalid_session_key',
      message: 'Unknown, expired or replaced session key. Use the key from the current wake or first message.',
    });
    const folder = path.join(f.base, 'autre-dossier');
    const stranger = unified.startFacade({ caseRoot: folder, profile: 'coordinateur', sessionKey: recycled });
    expect(stranger).toMatchObject({ ok: false, reason: 'invalid_session_key' });
  });

  it('vérifie le profil fil contre la clé du fil, son dossier et sa nature', async () => {
    const f = orchestrateurFixture({ central: true });
    await f.wake();
    const unified = unifiedRuntime(f.service);
    f.service.updateSettings(f.centralRoot!, { folders: [...f.dossiers] });
    const thread = await f.startThread(f.dossiers[0]);
    expect(thread.projectPath).toBe(f.dossiers[0]);
    const granted = unified.startFacade({ root: f.centralRoot!, caseRoot: f.dossiers[0], profile: 'fil', sessionKey: thread.key });
    expect(granted).toMatchObject({ ok: true, context: { profile: 'fil', caseRoot: f.dossiers[0], sessionKey: thread.key } });
    if (granted.ok) await granted.facade.close();
    expect(unified.startFacade({ root: f.centralRoot!, caseRoot: f.dossiers[1], profile: 'fil', sessionKey: thread.key })).toMatchObject({ ok: false, reason: 'wrong_folder' });
    expect(unified.startFacade({ root: f.centralRoot!, caseRoot: f.dossiers[0], profile: 'coordinateur', sessionKey: thread.key })).toMatchObject({ ok: false, reason: 'role_mismatch' });
    expect(unified.startFacade({ root: f.centralRoot!, caseRoot: f.dossiers[0], profile: 'fil', sessionKey: 'cle-inventee-fictive' })).toMatchObject({ ok: false, reason: 'invalid_session_key' });
    const key = await f.coordinatorKey();
    expect(unified.startFacade({ root: f.centralRoot!, caseRoot: f.dossiers[0], profile: 'fil', sessionKey: key })).toMatchObject({ ok: false, reason: 'role_mismatch' });
  });

  it('exécute une opération du fil au travers de la façade vérifiée, avec la clé réelle du service', async () => {
    const f = orchestrateurFixture();
    await f.wake();
    const thread = await f.startThread();
    const unified = unifiedRuntime(f.service);
    const facade = unified.startFacade({ caseRoot: f.base, profile: 'fil', sessionKey: thread.key, chat: 'chat-fictif', turn: 'tour-fictif' });
    expect(facade.ok).toBe(true);
    if (!facade.ok) return;
    mockLoopback(f.service, f.base);
    const connected = await connectFacade(facade.facade);
    try {
      const memory = await connected.call('thread.read_memory', { session_key: thread.key });
      expect(memory.isError).toBe(false);
      expect(() => JSON.parse(memory.text)).not.toThrow();
      const refused = await connected.call('thread.read_memory', { session_key: 'cle-inventee-fictive' });
      expect(refused.isError).toBe(true);
      expect(refused.text).toMatch(/session key/);
    } finally {
      await connected.close();
    }
  });

  it('refuse les opérations du coordinateur quand le profil a été forcé sans clé valide', async () => {
    const f = orchestrateurFixture();
    await f.wake();
    const facade = createUnifiedServer({ mode: 'native', context: { caseRoot: f.base, profile: 'coordinateur' } });
    mockLoopback(f.service, f.base);
    const connected = await connectFacade(facade);
    try {
      const outcome = {
        names: (await connected.tools()).map(tool => tool.name),
        refused: await connected.call('project.list_threads', { session_key: 'cle-inventee-fictive' }),
      };
      expect(outcome.names).toContain('project.list_threads');
      expect(outcome.names).not.toContain('features.Feature.list');
      expect(outcome.names).not.toContain('thread.read_memory');
      expect(outcome.refused.isError).toBe(true);
      expect(outcome.refused.text).toMatch(/session key/);
    } finally {
      await connected.close();
    }
  });

  it('expose pm_act sans annotation de lecture dans la façade compacte, pour que le SDK le masque en mode plan', async () => {
    const f = orchestrateurFixture();
    const unified = unifiedRuntime(f.service);
    const facade = unified.startFacade({ caseRoot: f.base, profile: 'dossier', mode: 'compact' });
    expect(facade.ok).toBe(true);
    if (!facade.ok) return;
    const connected = await connectFacade(facade.facade);
    try {
      const byName = new Map((await connected.tools()).map(tool => [tool.name, tool]));
      expect([...byName.keys()].sort()).toEqual(['consulter_article', 'consulter_decision', 'pm_act', 'pm_describe', 'pm_read', 'pm_search', 'volets_ouverts']);
      expect(byName.get('pm_act')?.annotations?.readOnlyHint).not.toBe(true);
      expect(byName.get('pm_read')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('pm_search')?.annotations?.readOnlyHint).toBe(true);
    } finally {
      await connected.close();
    }
  });

  it('ne laisse passer aucune clé de session dans les lancements ni aucune configuration persistante dans le dossier', async () => {
    const f = orchestrateurFixture();
    await f.wake();
    const key = await f.coordinatorKey();
    const unified = unifiedRuntime(f.service);
    const declaration = unified.serverDeclaration({ caseRoot: f.base, profile: 'coordinateur', sessionKey: key, mode: 'compact' });
    expect(declaration.ok).toBe(true);
    if (!declaration.ok) return;
    expect(declaration.server).toEqual({
      transport: 'stdio',
      command: 'node',
      args: [unified.serverScript, '--profile', 'coordinateur', '--mode', 'compact'],
      cwd: f.base,
      env: expect.any(Object),
    });
    expect(declaration.server.cwd).toBe(f.base);
    expect(JSON.stringify(declaration.server)).not.toContain(key);
    expect(fs.readdirSync(f.base).filter(name => name !== '.piecemaker')).toEqual([]);
    expect(fs.readdirSync(path.join(f.base, '.piecemaker'))).toEqual(['orchestrateur']);
    const refused = unified.serverDeclaration({ caseRoot: f.base, profile: 'coordinateur', sessionKey: 'cle-inventee-fictive' });
    expect(refused).toMatchObject({ ok: false, reason: 'invalid_session_key' });
  });
});
