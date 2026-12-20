import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { providerSkillsService } from '@/modules/providers/index.js';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const { createMistralHistory } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/mistral-sdk/history.js')).href) as {
  createMistralHistory(home: string): { load(sessionId: string): Promise<unknown>; save(sessionId: string, record: unknown): Promise<unknown> };
};
const { createMistralSdkRuntime } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/mistral-sdk/runtime.js')).href) as {
  createMistralSdkRuntime(
    history: unknown,
    legacyHistory: (id: string) => Promise<unknown[]>,
    home: string,
    authenticate: (userId: number) => unknown,
    loadTools: (...args: unknown[]) => Promise<unknown>,
  ): { run(command: string, options: Record<string, unknown>, writer: unknown, context: unknown): Promise<void> };
};
const { createMistralTools } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/mistral-sdk/tools.js')).href) as {
  createMistralTools(...args: unknown[]): Promise<{ close(): Promise<void> }>;
};
const { createUnifiedMcpRuntime } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/unified-mcp-runtime.js')).href) as {
  createUnifiedMcpRuntime(options: { authority: unknown; applicationRoot?: string }): unknown;
};
const { unifiedMcpSession } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/orchestrator-mcp.js')).href) as {
  unifiedMcpSession: symbol;
};

type MistralDefinition = { type: string; function: { name: string; description: string; parameters: Record<string, unknown> } };
type CapturedRequest = { tools?: MistralDefinition[]; messages: Array<{ role: string; content: unknown }> };

const COMPACT_SURFACE = new Set([
  'mcp__piecebridge__pm_search',
  'mcp__piecebridge__volets_ouverts',
  'mcp__piecebridge__pm_describe',
  'mcp__piecebridge__pm_read',
  'mcp__piecebridge__pm_act',
  'mcp__piecebridge__consulter_article',
  'mcp__piecebridge__consulter_decision',
]);

const roots: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function newRoot(prefix: string): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  roots.push(root);
  return root;
}

describe('budget de contexte à la frontière du SDK Mistral', () => {
  it('transmet au modèle exactement la surface compacte vérifiée, jamais les opérations natives ni les outils de production', async () => {
    const home = newRoot('mistral-budget-home-');
    const caseRoot = newRoot('mistral-budget-dossier-');
    vi.spyOn(providerSkillsService, 'listProviderSkills').mockResolvedValue([]);

    const requests: CapturedRequest[] = [];
    const authenticate = () => ({
      client: {
        chat: {
          stream: async (request: CapturedRequest) => {
            requests.push(structuredClone(request));
            return (async function* () {
              yield { data: { choices: [{ delta: { content: 'Réponse fictive du dossier Exemple.' } }] } };
            })();
          },
        },
      },
      close: async () => {},
    });

    const unified = createUnifiedMcpRuntime({
      authority: {
        verifyUnifiedSessionRole: (_root: string, sessionKey: string, profile: string) =>
          profile === 'fil' && sessionKey === 'cle-fil-fictive' ? { ok: true as const } : { ok: false as const, reason: 'invalid_session_key' as const },
      },
      applicationRoot: process.cwd(),
    });

    const runtime = createMistralSdkRuntime(
      createMistralHistory(home),
      async () => [],
      home,
      authenticate,
      (...loadArgs: unknown[]) => createMistralTools(...loadArgs, unified),
    );

    const context = {
      resolveProviderSessionId: (id: string) => id ?? null,
      resolveResumeModel: async (_id: string, model: string) => model || 'mistral-small-latest',
      getProviderModels: async () => ({ OPTIONS: [], DEFAULT: 'mistral-small-latest' }),
      normalizeMessage: () => [],
      isProviderInstalled: async () => true,
    };
    const writer = { userId: 1, send() {} };
    await runtime.run(
      'Demande fictive du dossier Exemple',
      { sessionId: 'mistral-budget-fictif', cwd: caseRoot, projectPath: caseRoot, [unifiedMcpSession]: { caseRoot, profile: 'fil', sessionKey: 'cle-fil-fictive' } },
      writer,
      context,
    );

    expect(requests.length).toBe(1);
    const definitions = requests[0].tools ?? [];
    const names = definitions.map(definition => definition.function.name);
    const piecebridge = definitions.filter(definition => definition.function.name.startsWith('mcp__piecebridge__'));
    expect(new Set(piecebridge.map(definition => definition.function.name))).toEqual(COMPACT_SURFACE);
    expect(piecebridge).toHaveLength(COMPACT_SURFACE.size);
    expect(names.some(name => /^mcp__(legifrance|features|artifacts|fil|orchestrateur)__/.test(name))).toBe(false);
    expect(names).toContain('Read');

    const surface = JSON.stringify(piecebridge);
    expect(surface).not.toMatch(/"(?:features|artifacts|thread|project)\./);
    expect(surface).not.toContain('legal.connexion');
    expect(surface).not.toContain('cle-fil-fictive');
    expect(JSON.stringify(requests[0])).not.toContain('cle-fil-fictive');

    const byName = new Map(piecebridge.map(definition => [definition.function.name, definition]));
    const pmRead = byName.get('mcp__piecebridge__pm_read')?.function.parameters as { required?: string[]; properties?: Record<string, unknown> };
    expect(pmRead.required).toEqual(['operation', 'args']);
    const article = byName.get('mcp__piecebridge__consulter_article')?.function.parameters as { properties?: Record<string, Record<string, unknown>> };
    expect(article.properties?.article_id).toMatchObject({ type: 'string' });
    expect(byName.get('mcp__piecebridge__pm_act')?.function.description).toContain('pm_act');
  });
});
