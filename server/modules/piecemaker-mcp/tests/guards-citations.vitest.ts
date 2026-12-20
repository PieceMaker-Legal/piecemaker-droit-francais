import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createNormalizedMessage } from '@/shared/utils.js';

import { canonicalHookFields, createDispatchSession, legalSourceIdOf, resolveCallIdentity, UNIFIED_SERVER_NAME } from '../index.js';
import type { CallIdentity, DispatchOutcome } from '../index.js';


const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const scriptsDirectory = path.resolve(moduleDirectory, '../../../piecemaker/vendor/piecemaker-plugin/scripts');
const pluginDirectory = path.resolve(scriptsDirectory, '..');
const vendorDirectory = path.resolve(pluginDirectory, '..');

const roots: string[] = [];
const envSaves: Array<() => void> = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const restore of envSaves.splice(0)) restore();
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

async function newRoot(prefix: string, withAgents = false, withPiecemaker = false): Promise<string> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  roots.push(root);
  if (withPiecemaker) fs.mkdirSync(path.join(root, '.piecemaker'), { recursive: true });
  if (withAgents) {
    fs.mkdirSync(path.join(root, '.vibe', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(root, '.vibe', 'agents', 'research-maker.toml'), 'instructions = "Recherche fictive."\n');
  }
  return root;
}

const harnessDirectory = path.resolve(moduleDirectory, '../../../piecemaker/harness');
const mistralDirectory = path.resolve(moduleDirectory, '../../../piecemaker/mistral-sdk');

type CitationTurnApi = {
  observe: (message: unknown) => void;
  text: (text: string) => string;
  finish: () => Promise<string>;
};
type CitationStoreApi = {
  read: (token: string) => Promise<{ citation: { verified: boolean }; source: string } | null>;
};
type MistralTool = { name: string; execute: (input: Record<string, unknown>) => Promise<string> };
type MistralToolbox = { tools: Map<string, MistralTool>; close: () => Promise<void> };

const loadScript = async (name: string): Promise<Record<string, unknown>> =>
  await import(pathToFileURL(path.join(scriptsDirectory, name)).href) as Record<string, unknown>;
const { createCitationTurn } = await import(pathToFileURL(path.join(harnessDirectory, 'citation-turn.js')).href) as {
  createCitationTurn: (options: { cwd: string; sessionId: string; store: CitationStoreApi }) => CitationTurnApi;
};
const { createCitationStore } = await import(pathToFileURL(path.join(harnessDirectory, 'citation-store.js')).href) as {
  createCitationStore: (file: string) => CitationStoreApi;
};
const { createMistralTools } = await import(pathToFileURL(path.join(mistralDirectory, 'tools.js')).href) as {
  createMistralTools: (cwd: string, disabledSkills: unknown, signal: AbortSignal, userHome?: string, coordinator?: boolean, agentType?: string) => Promise<MistralToolbox>;
};

const resultOf = (outcome: DispatchOutcome) => {
  if (outcome.refused) throw new Error(outcome.message);
  return outcome.result;
};

const block = (citations: unknown[]) => `<CITATIONS>${JSON.stringify(citations)}</CITATIONS>`;

describe('identité canonique résolue depuis le registre', () => {
  it('reconnaît les noms historiques des serveurs pendant la transition', () => {
    expect(resolveCallIdentity('mcp__legifrance__Search_Jurisprudence', { query: 'bail commercial' })).toMatchObject({
      operationId: 'legal.Search_Jurisprudence',
      server: 'legifrance',
      tool: 'Search_Jurisprudence',
      classification: 'read',
      meta: null,
    });
    expect(resolveCallIdentity('legifrance_consulter_decision', { text_id: 'JURITEXT1' })).toMatchObject({ operationId: 'legal.consulter_decision', classification: 'read' });
    expect(resolveCallIdentity('mcp__features__Feature', { action: 'run', name: 'tabular_review', command: 'prepare_review', args: { mode: 'recherche' } })).toMatchObject({
      operationId: 'features.tabular_review.prepare_review',
      server: 'features',
      tool: 'Feature',
      action: 'run',
      classification: 'action',
      fixedParameters: { feature: 'tabular_review', command: 'prepare_review' },
    });
    expect(resolveCallIdentity('mcp__features__Feature', { action: 'list' })).toMatchObject({ operationId: 'features.Feature.list', classification: 'read' });
    expect(resolveCallIdentity('mcp__fil__read_memory', { subject: 'delais' })).toMatchObject({ operationId: 'thread.read_memory', server: 'fil' });
    expect(resolveCallIdentity('mcp__orchestrateur__list_threads', {})).toMatchObject({ operationId: 'project.list_threads', server: 'orchestrateur' });
    expect(resolveCallIdentity('mcp__artifacts__Artifact', { action: 'read', url: 'piecemaker://artifact/exemple' })).toMatchObject({ operationId: 'artifacts.Artifact.read', classification: 'read' });
  });

  it('reconnaît les noms natifs du serveur unifié et les appels compacts pm_read et pm_act', () => {
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__legal.consulter_article`, { article_id: 'LEGIARTI000032040777' })).toMatchObject({
      operationId: 'legal.consulter_article',
      server: 'legifrance',
      classification: 'read',
    });
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__features.tabular_review.prepare_review`, { mode: 'recherche', name: 'Rupture fictive' })).toMatchObject({
      operationId: 'features.tabular_review.prepare_review',
      classification: 'action',
      arguments: { mode: 'recherche', name: 'Rupture fictive' },
    });
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.consulter_decision', args: { text_id: 'JURITEXT1' } })).toMatchObject({
      operationId: 'legal.consulter_decision',
      classification: 'read',
      meta: 'pm_read',
      arguments: { text_id: 'JURITEXT1' },
    });
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_act`, { operation: 'features.tabular_review.prepare_review', args: { mode: 'recherche' } })).toMatchObject({
      operationId: 'features.tabular_review.prepare_review',
      meta: 'pm_act',
    });
    expect(resolveCallIdentity('pm_act', { operation: 'legal.Search_Code', args: { query: 'bail' } })).toMatchObject({ operationId: 'legal.Search_Code', meta: 'pm_act' });
  });

  it('refuse toute identité hors registre et ne laisse jamais le modèle fixer l’identité', () => {
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.aucune', args: {} })).toBe(null);
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: '', args: {} })).toBe(null);
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_search`, { query: 'bail' })).toBe(null);
    expect(resolveCallIdentity('pm_describe', { operations: ['legal.consulter_article'] })).toBe(null);
    expect(resolveCallIdentity('mcp__serveur-inconnu__Feature', { action: 'list' })).toBe(null);
    expect(resolveCallIdentity('Bash', { command: 'pm okf verify' })).toBe(null);
    expect(resolveCallIdentity('file_system.bash', { command: 'pm okf verify' })).toBe(null);
    expect(resolveCallIdentity('read_memory', { subject: 'delais' })).toBe(null);
    expect(resolveCallIdentity('consulter_decision', { text_id: 'JURITEXT1' })).toMatchObject({ operationId: 'legal.consulter_decision' });
  });

  it('tient le contexte de sous-agent du runtime, jamais des arguments du modèle', () => {
    const spoof = { operation: 'legal.Search_Jurisprudence', agent_type: 'research-maker', subagent: 'research-maker', args: {} };
    const identity = resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, spoof);
    expect(identity).toMatchObject({ subagent: null, chat: null, turn: null });
    expect(resolveCallIdentity('mcp__legifrance__Search_Jurisprudence', { agent_type: 'research-maker' }, { subagent: 'research-maker' })).toMatchObject({ subagent: 'research-maker' });
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, spoof, { subagent: 'research-maker', chat: 'chat-exemple', turn: 'tour-exemple' }))
      .toMatchObject({ subagent: 'research-maker', chat: 'chat-exemple', turn: 'tour-exemple' });
  });

  it('extrait l’identifiant de source des lecteurs juridiques, pour les lecteurs directs comme pour un appel compact', () => {
    const readers = [
      resolveCallIdentity('mcp__legifrance__consulter_decision', { text_id: 'JURITEXT1' }),
      resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__legal.consulter_decision`, { text_id: 'JURITEXT1' }),
      resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.consulter_decision', args: { text_id: 'JURITEXT1' } }),
    ];
    expect(readers).toHaveLength(3);
    expect(new Set(readers.map((identity) => legalSourceIdOf(identity as CallIdentity)))).toEqual(new Set(['JURITEXT1']));
    const article = resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.consulter_article', args: { article_id: 'LEGIARTI000032040777' } });
    expect(legalSourceIdOf(article as CallIdentity)).toBe('LEGIARTI000032040777');
    expect(resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_search`, { query: 'JURITEXT1' })).toBe(null);
    const invalide = resolveCallIdentity('mcp__legifrance__consulter_decision', { text_id: 'id;invalide/échappé' });
    expect(legalSourceIdOf(invalide as CallIdentity)).toBe(null);
  });
});

describe('le dispatch transmet l’identité canonique en sortie d’appel', () => {
  it('joint l’opération résolue, ses arguments validés et le contexte de la session', async () => {
    const root = await newRoot('guards-dispatch-');
    fs.writeFileSync(path.join(root, 'page.html'), '<!doctype html><title>Dossier Exemple</title>');
    const session = createDispatchSession({
      profile: 'dossier',
      caseRoot: root,
      artifactsTemplatesHome: path.join(root, 'home'),
      subagent: 'research-maker',
      chat: 'chat-exemple',
      turn: 'tour-exemple',
    });
    try {
      const listing = await session.call('read', 'features.Feature.list', {});
      expect(listing.refused).toBe(false);
      expect(listing.refused === false && listing.identity).toMatchObject({
        operationId: 'features.Feature.list',
        server: 'features',
        tool: 'Feature',
        action: 'list',
        fixedParameters: { action: 'list' },
        classification: 'read',
        arguments: {},
        meta: null,
        subagent: 'research-maker',
        chat: 'chat-exemple',
        turn: 'tour-exemple',
      });
      const publish = await session.call('act', 'artifacts.Artifact.publish', { file_path: path.join(root, 'page.html') });
      expect(publish.refused).toBe(false);
      expect(publish.refused === false && publish.identity).toMatchObject({
        operationId: 'artifacts.Artifact.publish',
        classification: 'action',
        arguments: { file_path: path.join(root, 'page.html') },
      });
      const forwarded = await session.call('act', 'features.tabular_review.prepare_review', { mode: 'recherche' }, { meta: 'pm_act' });
      expect(forwarded.refused === false && forwarded.identity).toMatchObject({
        operationId: 'features.tabular_review.prepare_review',
        fixedParameters: { feature: 'tabular_review', command: 'prepare_review' },
        classification: 'action',
        meta: 'pm_act',
        arguments: { mode: 'recherche' },
      });
    } finally {
      await session.close();
    }
  });

  it('refuse un argument de contexte fourni par le modèle et garde le refus sans identité', async () => {
    const root = await newRoot('guards-dispatch-');
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: path.join(root, 'home'), subagent: null });
    try {
      const spoof = await session.call('read', 'features.Feature.list', { agent_type: 'research-maker' });
      expect(spoof).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      const refused = await session.call('read', 'features.aucune', {});
      expect(refused).toMatchObject({ refused: true, reason: 'unknown_operation' });
      expect((refused as { identity?: unknown }).identity).toBeUndefined();
    } finally {
      await session.close();
    }
  });

  it('transmet l’identité des opérations du fil, avec la clé de session des arguments', async () => {
    const root = await newRoot('guards-fil-');
    const fetch = vi.spyOn(globalThis, 'fetch');
    const session = createDispatchSession({ profile: 'fil', caseRoot: root });
    try {
      fetch.mockResolvedValue({ ok: true, json: async () => ({ sujets: ['Délais fictifs.'] }) } as unknown as Response);
      const outcome = await session.call('read', 'thread.read_memory', { session_key: 'cle-fil-fictive', subject: 'delais' });
      expect(outcome.refused).toBe(false);
      expect(outcome.refused === false && outcome.identity).toMatchObject({
        operationId: 'thread.read_memory',
        server: 'fil',
        tool: 'read_memory',
        classification: 'read',
        arguments: { session_key: 'cle-fil-fictive', subject: 'delais' },
      });
      expect(resultOf(outcome).isError).not.toBe(true);
    } finally {
      await session.close();
    }
  });
});

describe('la garde recherche reçoit l’opération résolue et bloque les appels compacts', () => {
  it('refuse une recherche compacte ou native du serveur unifié quand research-maker est installé', async () => {
    const { searchDecision } = await loadScript('guard-legal-search.mjs') as { searchDecision: (payload: unknown, options?: { home?: string }) => Record<string, unknown> | null };
    const home = await newRoot('guards-home-');
    fs.mkdirSync(path.join(home, '.vibe', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(home, '.vibe', 'agents', 'research-maker.toml'), 'instructions = "Recherche fictive."\n');
    const payload = (tool_name: string, tool_input: unknown, extra: Record<string, unknown> = {}) => ({
      tool_name,
      tool_input,
      cwd: home,
      ...extra,
    });
    const identity = resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.Search_Jurisprudence', args: { query: 'bail commercial' } });
    expect(identity).not.toBe(null);
    const canonical = canonicalHookFields(identity as CallIdentity);
    const runtimePayload = { ...payload('mcp__piecebridge__pm_read', { operation: 'legal.Search_Jurisprudence', args: {} }), ...canonical };
    expect((searchDecision(runtimePayload, { home }) as { hookSpecificOutput: { permissionDecision: string } }).hookSpecificOutput.permissionDecision).toBe('deny');
    expect(searchDecision(payload(`mcp__${UNIFIED_SERVER_NAME}__legal.Search_Code`, { query: 'bail' }), { home })).toMatchObject({ hookSpecificOutput: { permissionDecision: 'deny' } });
    expect(searchDecision(payload('mcp__legifrance__Search_Jurisprudence', { query: 'bail' }), { home })).toMatchObject({ hookSpecificOutput: { permissionDecision: 'deny' } });
  });

  it('laisse passer le lecteur direct, le sous-agent runtime et un dossier sans research-maker', async () => {
    const { searchDecision } = await loadScript('guard-legal-search.mjs') as { searchDecision: (payload: unknown, options?: { home?: string }) => Record<string, unknown> | null };
    const home = await newRoot('guards-home-');
    fs.mkdirSync(path.join(home, '.vibe', 'agents'), { recursive: true });
    fs.writeFileSync(path.join(home, '.vibe', 'agents', 'research-maker.toml'), 'instructions = "Recherche fictive."\n');
    const bareHome = await newRoot('guards-dossier-home-');
    const bare = await newRoot('guards-dossier-');
    const payload = (extra: Record<string, unknown>) => ({ cwd: home, ...extra });
    expect(searchDecision(payload({ tool_name: `mcp__${UNIFIED_SERVER_NAME}__pm_read`, tool_input: { operation: 'legal.consulter_article', args: { article_id: 'LEGIARTI000032040777' } } }), { home })).toBe(null);
    expect(searchDecision(payload({ tool_name: `mcp__${UNIFIED_SERVER_NAME}__pm_act`, tool_input: { operation: 'legal.Search_Jurisprudence', args: {} }, agent_type: 'research-maker' }), { home })).toBe(null);
    expect(searchDecision(payload({ tool_name: `mcp__${UNIFIED_SERVER_NAME}__pm_read`, tool_input: { operation: 'legal.Search_Jurisprudence', args: {}, agent_type: 'research-maker' } }), { home }))
      .toMatchObject({ hookSpecificOutput: { permissionDecision: 'deny' } });
    expect(searchDecision({ cwd: bare, tool_name: `mcp__${UNIFIED_SERVER_NAME}__pm_read`, tool_input: { operation: 'legal.Search_Jurisprudence', args: {} } }, { home: bareHome })).toBe(null);
  });
});

describe('le Hérisson reçoit l’identité Features après une commande concernée', () => {
  it('reconstitue la commande pm depuis l’identité canonique, compacte ou native', async () => {
    const { featureReport } = await loadScript('herisson.mjs') as { featureReport: (payload: unknown, options?: { run?: unknown }) => Promise<{ hookSpecificOutput: { additionalContext: string } } | null> };
    const dossier = await newRoot('guards-herisson-', false, true);
    const calls: string[] = [];
    const run = async (args: string[]) => { calls.push(args.join(' ')); return { code: 0, stdout: 'Recherche « Rupture fictive » : bloquée', stderr: '' }; };
    const report = async (payload: Record<string, unknown>) => {
      calls.length = 0;
      const output = await featureReport(payload, { run });
      return { calls: [...calls], context: output?.hookSpecificOutput?.additionalContext ?? '' };
    };
    const compactIdentity = resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__pm_act`, { operation: 'features.tabular_review.prepare_review', args: { mode: 'recherche', name: 'Rupture fictive' } });
    const compact = await report({ tool_name: `mcp__${UNIFIED_SERVER_NAME}__pm_act`, cwd: dossier, tool_input: { operation: 'features.tabular_review.prepare_review', args: { mode: 'recherche', name: 'Rupture fictive' } }, ...canonicalHookFields(compactIdentity as CallIdentity) });
    expect(compact.calls).toEqual([`tabular_review verifier --dossier ${dossier}`]);
    expect(compact.context).toMatch(/Automatic check \(revue\): pm tabular_review verifier/);
    const nativeIdentity = resolveCallIdentity(`mcp__${UNIFIED_SERVER_NAME}__features.tabular_review.prepare_review`, { mode: 'recherche', name: 'Rupture fictive' });
    const native = await report({ tool_name: `mcp__${UNIFIED_SERVER_NAME}__features.tabular_review.prepare_review`, cwd: dossier, tool_input: { mode: 'recherche', name: 'Rupture fictive' }, ...canonicalHookFields(nativeIdentity as CallIdentity) });
    expect(native.calls).toEqual([`tabular_review verifier --dossier ${dossier}`]);
    const historical = await report({ tool_name: 'mcp__features__Feature', cwd: dossier, tool_input: { action: 'run', name: 'tabular_review', command: 'run_review', args: {} } });
    expect(historical.calls).toEqual([`tabular_review verifier --dossier ${dossier}`]);
    const lecture = await report({ tool_name: `mcp__${UNIFIED_SERVER_NAME}__features.Feature.list`, cwd: dossier, tool_input: {} });
    expect(lecture.calls).toEqual([]);
    expect(lecture.context).toBe('');
  });
});

describe('les matchers déclenchent les hooks pour les noms natifs et les méta-outils', () => {
  const unifiedNames = [
    `mcp__${UNIFIED_SERVER_NAME}__legal.Search_Jurisprudence`,
    `mcp__${UNIFIED_SERVER_NAME}__legal.Search_Code`,
    `mcp__${UNIFIED_SERVER_NAME}__pm_read`,
    `mcp__${UNIFIED_SERVER_NAME}__pm_act`,
  ];
  const herissonNames = [`mcp__${UNIFIED_SERVER_NAME}__features.tabular_review.prepare_review`, `mcp__${UNIFIED_SERVER_NAME}__pm_act`];

  it('couvre les anciens noms et les nouveaux dans les matchers Claude du plugin', () => {
    const hooks = JSON.parse(fs.readFileSync(path.join(pluginDirectory, 'hooks', 'hooks.json'), 'utf8')).hooks;
    const legal = hooks.PreToolUse.filter((group: { hooks: Array<{ command: string }> }) => group.hooks.some((hook) => hook.command.includes('guard-legal-search.mjs')));
    expect(legal).toHaveLength(1);
    for (const name of ['mcp__legifrance__Search_Jurisprudence', ...unifiedNames]) {
      expect(new RegExp(legal[0].matcher).test(name)).toBe(true);
    }
    expect(new RegExp(legal[0].matcher).test(`mcp__${UNIFIED_SERVER_NAME}__legal.consulter_article`)).toBe(false);
    const herisson = hooks.PostToolUse.filter((group: { hooks: Array<{ command: string }> }) => group.hooks.some((hook) => hook.command.includes('herisson.mjs')));
    expect(herisson).toHaveLength(1);
    for (const name of ['Write', 'Edit', 'Bash', 'mcp__features__Feature', ...herissonNames]) {
      expect(new RegExp(herisson[0].matcher).test(name)).toBe(true);
    }
  });

  it('installe les mêmes matchers dans les hooks Codex', async () => {
    const home = await newRoot('guards-codex-');
    fs.mkdirSync(path.join(home, '.codex'), { recursive: true });
    const codex = await import(pathToFileURL(path.join(vendorDirectory, 'installer', 'lib', 'codex-skills.mjs')).href) as {
      installCodexLegalSearchHook: (repoRoot: string, userHome: string) => unknown;
      installCodexHerissonHook: (repoRoot: string, userHome: string) => unknown;
      codexLegalSearchHookStatus: (repoRoot: string, userHome: string) => { ok: boolean };
      codexHerissonHookStatus: (repoRoot: string, userHome: string) => { ok: boolean };
    };
    expect(codex.installCodexLegalSearchHook(vendorDirectory, home)).toMatchObject({ ok: true });
    expect(codex.installCodexHerissonHook(vendorDirectory, home)).toMatchObject({ ok: true });
    expect(codex.codexLegalSearchHookStatus(vendorDirectory, home).ok).toBe(true);
    expect(codex.codexHerissonHookStatus(vendorDirectory, home).ok).toBe(true);
    const document = JSON.parse(fs.readFileSync(path.join(home, '.codex', 'hooks.json'), 'utf8')).hooks;
    const legal = document.PreToolUse.filter((group: { hooks: Array<{ command: string }> }) => group.hooks.some((hook) => hook.command.includes('guard-legal-search.mjs')));
    expect(legal).toHaveLength(1);
    for (const name of ['mcp__legifrance__Search_Jurisprudence', ...unifiedNames]) {
      expect(new RegExp(`^${legal[0].matcher}$`).test(name)).toBe(true);
    }
    const herisson = document.PostToolUse.filter((group: { hooks: Array<{ command: string }> }) => group.hooks.some((hook) => hook.command.includes('herisson.mjs')));
    expect(herisson).toHaveLength(1);
    for (const name of ['Bash', 'apply_patch', 'mcp__features__Feature', ...herissonNames]) {
      expect(new RegExp(herisson[0].matcher).test(name)).toBe(true);
    }
  });

  it('traduit les noms Vibe du serveur unifié en noms Claude canoniques', async () => {
    const { claudeToolName } = await loadScript('vibe-hook.mjs') as { claudeToolName: (name: string) => string };
    expect(claudeToolName('piecebridge_pm_act')).toBe(`mcp__${UNIFIED_SERVER_NAME}__pm_act`);
    expect(claudeToolName('piecebridge_pm_read')).toBe(`mcp__${UNIFIED_SERVER_NAME}__pm_read`);
    expect(claudeToolName('piecebridge_legal.Search_Jurisprudence')).toBe(`mcp__${UNIFIED_SERVER_NAME}__legal.Search_Jurisprudence`);
    expect(claudeToolName('legifrance_Search_Jurisprudence')).toBe('mcp__legifrance__Search_Jurisprudence');
  });
});

describe('preuves de lecture du harnas de citations', () => {
  const decision = (toolName: string, toolInput: Record<string, unknown>, toolId = 'appel-1') =>
    createNormalizedMessage({ provider: 'claude', sessionId: 'session', kind: 'tool_use', toolId, toolName, toolInput });
  const decisionText = 'DÉCISION: Cour de cassation, Chambre commerciale, 23 janvier 2016, 14-11.111\n\n=====\nTEXTE INTÉGRAL:\n=====\nExtrait lu dans ce tour.\nLien: https://example.org';
  const citation = block([{ ref: 1, decision_id: 'JURITEXT1', quote: 'Extrait lu dans ce tour.' }]);

  async function newTurn(prefix: string) {
    const cwd = await newRoot(prefix);
    const store = createCitationStore(path.join(cwd, '.store'));
    return { cwd, store, turn: createCitationTurn({ cwd, sessionId: 'session', store }) };
  }

  it('associe une consultation réussie au bon appel, au bon tour et au bon texte, quel que soit le nom', async () => {
    for (const [toolName, toolInput] of [
      ['mcp__legifrance__consulter_decision', { text_id: 'JURITEXT1' }],
      [`mcp__${UNIFIED_SERVER_NAME}__legal.consulter_decision`, { text_id: 'JURITEXT1' }],
      [`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.consulter_decision', args: { text_id: 'JURITEXT1' } }],
    ] as const) {
      const { cwd, store, turn } = await newTurn('guards-citations-');
      turn.observe(decision(toolName, toolInput));
      turn.observe(createNormalizedMessage({ provider: 'claude', sessionId: 'session', kind: 'tool_result', toolId: 'appel-1', content: decisionText }));
      turn.text(citation);
      const suffix = await turn.finish();
      expect(suffix).not.toMatch(/#piecemaker-cite-miss/);
      const token = /#piecemaker-citation=([a-f0-9]{64})/.exec(suffix)?.[1];
      expect(token).toBeTruthy();
      expect((await store.read(token!))?.citation.verified).toBe(true);
      expect((await store.read(token!))?.source).toContain('Extrait lu dans ce tour.');
    }
  });

  it(' refuse une erreur, une lecture d’un autre tour et une sortie de sous-agent comme lecture personnelle', async () => {
    const other = await newTurn('guards-citations-');
    other.turn.observe(decision(`mcp__${UNIFIED_SERVER_NAME}__legal.consulter_decision`, { text_id: 'JURITEXT1' }));
    other.turn.observe(createNormalizedMessage({ provider: 'claude', sessionId: 'session', kind: 'tool_result', toolId: 'appel-1', content: decisionText }));
    other.turn.text(citation);
    await other.turn.finish();

    const cases: Record<string, unknown>[] = [
      { isError: true },
      { parentToolUseId: 'sous-agent' },
    ];
    for (const extra of cases) {
      const { turn } = await newTurn('guards-citations-');
      turn.observe(decision(`mcp__${UNIFIED_SERVER_NAME}__pm_read`, { operation: 'legal.consulter_decision', args: { text_id: 'JURITEXT1' } }));
      turn.observe(createNormalizedMessage({
        provider: 'claude',
        sessionId: 'session',
        toolId: 'appel-1',
        kind: 'tool_result',
        content: decisionText,
        ...extra,
      } as Parameters<typeof createNormalizedMessage>[0]));
      turn.text(citation);
      expect(await turn.finish()).toMatch(/#piecemaker-cite-miss/);
    }

    const replay = await newTurn('guards-citations-');
    replay.turn.text(citation);
    expect(await replay.turn.finish()).toMatch(/#piecemaker-cite-miss/);
  });

  it('garde les lecteurs directs comme parcours de référence : pm_search ne crée aucune lecture', async () => {
    const { turn } = await newTurn('guards-citations-');
    turn.observe(decision(`mcp__${UNIFIED_SERVER_NAME}__pm_search`, { query: 'JURITEXT1' }));
    turn.observe(createNormalizedMessage({ provider: 'claude', sessionId: 'session', kind: 'tool_result', toolId: 'appel-1', content: 'Résultat fictif : legal.consulter_decision.' }));
    turn.text(citation);
    expect(await turn.finish()).toMatch(/#piecemaker-cite-miss/);
  });
});

function fakeUnifiedServerScript(tools: unknown[]): string {
  return [
    `const TOOLS = ${JSON.stringify(tools)};`,
    "const SUPPORTED = ['2024-11-05', '2025-06-18', '2025-11-25'];",
    "const write = (message) => process.stdout.write(JSON.stringify(message) + '\\n');",
    'function handle(request) {',
    "  const method = request.method ?? '';",
    "  if (method === 'initialize') {",
    "    const requested = typeof request.params?.protocolVersion === 'string' ? request.params.protocolVersion : '';",
    "    write({ jsonrpc: '2.0', id: request.id, result: { protocolVersion: SUPPORTED.includes(requested) ? requested : '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'piecebridge-fictif', version: '0.1.0' } } });",
    '    return;',
    '  }',
    "  if (method === 'notifications/initialized') return;",
    "  if (method === 'tools/list') { write({ jsonrpc: '2.0', id: request.id, result: { tools: TOOLS } }); return; }",
    "  if (method === 'tools/call') { write({ jsonrpc: '2.0', id: request.id, result: { content: [{ type: 'text', text: 'Résultat fictif de ' + String(request.params?.name) + ' : ' + JSON.stringify(request.params?.arguments ?? {}) }] } }); return; }",
    "  if (request.id !== undefined) write({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Méthode inconnue : ' + method } });",
    '}',
    "let buffer = '';",
    "process.stdin.setEncoding('utf8');",
    "process.stdin.on('data', (chunk) => {",
    '  buffer += chunk;',
    "  let index = buffer.indexOf('\\n');",
    '  while (index >= 0) {',
    '    const line = buffer.slice(0, index).trim();',
    '    buffer = buffer.slice(index + 1);',
    '    if (line) handle(JSON.parse(line));',
    "    index = buffer.indexOf('\\n');",
    '  }',
    '});',
    "process.stdin.on('end', () => process.exit(0));",
  ].join('\n');
}

describe('le SDK Mistral transmet l’identité aux protections', () => {
  const compactTools = [
    { name: 'pm_read', description: 'Lecture compacte fictive.', inputSchema: { type: 'object', properties: { operation: { type: 'string' }, args: { type: 'object' } }, required: ['operation'], additionalProperties: false } },
    { name: 'pm_act', description: 'Action compacte fictive.', inputSchema: { type: 'object', properties: { operation: { type: 'string' }, args: { type: 'object' } }, required: ['operation'], additionalProperties: false } },
  ];

  async function mistralSession(prefix: string, servers: Record<string, unknown[]>, withAgents = true) {
    const cwd = await newRoot(prefix, withAgents, true);
    const home = await newRoot(`${prefix}home-`);
    const mcpServers: Record<string, { command: string; args: string[] }> = {};
    for (const [name, tools] of Object.entries(servers)) {
      const script = path.join(cwd, `${name}-fictif.mjs`);
      fs.writeFileSync(script, fakeUnifiedServerScript(tools));
      mcpServers[name] = { command: process.execPath, args: [script] };
    }
    fs.writeFileSync(path.join(cwd, '.mcp.json'), JSON.stringify({ mcpServers }));
    const controller = new AbortController();
    const toolbox = await createMistralTools(cwd, [], controller.signal, home);
    return { cwd, home, controller, toolbox };
  }

  it('empêche un appel compact de contourner la restriction des recherches à research-maker', async () => {
    const { toolbox, controller } = await mistralSession('guards-mistral-', { piecebridge: compactTools });
    try {
      const search = toolbox.tools.get(`mcp__${UNIFIED_SERVER_NAME}__pm_read`);
      expect(search).toBeTruthy();
      await expect(search!.execute({ operation: 'legal.Search_Jurisprudence', args: { query: 'bail commercial' } })).rejects.toThrow(/research-maker/);
      await expect(search!.execute({ operation: 'legal.Search_Jurisprudence', args: { query: 'bail commercial' }, agent_type: 'research-maker' }))
        .rejects.toThrow(/research-maker/);
      const read = toolbox.tools.get(`mcp__${UNIFIED_SERVER_NAME}__pm_read`);
      await expect(read!.execute({ operation: 'legal.consulter_decision', args: { text_id: 'JURITEXT1' } })).resolves.toContain('legal.consulter_decision');
    } finally {
      await toolbox.close();
      controller.abort();
    }
  });

  it('laisse le contexte de sous-agent du runtime lever la restriction', async () => {
    const controller = new AbortController();
    const cwd = await newRoot('guards-mistral-agent-', true, true);
    const home = await newRoot('guards-mistral-agent-home-');
    const script = path.join(cwd, 'piecebridge-fictif.mjs');
    fs.writeFileSync(script, fakeUnifiedServerScript(compactTools));
    fs.writeFileSync(path.join(cwd, '.mcp.json'), JSON.stringify({ mcpServers: { piecebridge: { command: process.execPath, args: [script] } } }));
    const toolbox = await createMistralTools(cwd, [], controller.signal, home, false, 'research-maker');
    try {
      const search = toolbox.tools.get(`mcp__${UNIFIED_SERVER_NAME}__pm_read`);
      await expect(search!.execute({ operation: 'legal.Search_Jurisprudence', args: { query: 'bail commercial' } })).resolves.toContain('legal.Search_Jurisprudence');
    } finally {
      await toolbox.close();
      controller.abort();
    }
  });

  it('ne change rien pour les noms historiques : la restriction reste celle de la boîte à outils', async () => {
    const legacyTools = [
      { name: 'Search_Jurisprudence', description: 'Recherche fictive.', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
    ];
    const { toolbox, controller } = await mistralSession('guards-mistral-legacy-', { legifrance: legacyTools });
    try {
      const search = toolbox.tools.get('mcp__legifrance__Search_Jurisprudence');
      expect(search).toBeTruthy();
      await expect(search!.execute({ query: 'bail commercial' })).resolves.toContain('Search_Jurisprudence');
    } finally {
      await toolbox.close();
      controller.abort();
    }
  });

  it('donne au Hérisson l’identité Features après une commande concernée appelée en compact', async () => {
    const { cwd, home, controller, toolbox } = await mistralSession('guards-mistral-herisson-', { piecebridge: compactTools });
    const previousHome = process.env.HOME;
    const previousState = process.env.PIECEMAKER_HERISSON_ETAT;
    const stateDirectory = await newRoot('guards-herisson-etat-');
    process.env.HOME = home;
    process.env.PIECEMAKER_HERISSON_ETAT = stateDirectory;
    envSaves.push(() => {
      process.env.HOME = previousHome;
      if (previousState === undefined) delete process.env.PIECEMAKER_HERISSON_ETAT;
      else process.env.PIECEMAKER_HERISSON_ETAT = previousState;
    });
    try {
      const act = toolbox.tools.get(`mcp__${UNIFIED_SERVER_NAME}__pm_act`);
      const result = await act!.execute({ operation: 'features.tabular_review.prepare_review', args: { mode: 'recherche', name: 'Rupture fictive' } });
      expect(result).toMatch(/Résultat fictif de pm_act/);
      expect(result).toMatch(/Automatic check \(revue\): pm tabular_review verifier/);
      expect(fs.readdirSync(stateDirectory).length).toBeGreaterThan(0);
    } finally {
      await toolbox.close();
      controller.abort();
    }
  });
});
