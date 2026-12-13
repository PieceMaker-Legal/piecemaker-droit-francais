import assert from 'node:assert/strict';
import test from 'node:test';

import type { IProviderRuntime } from '@/shared/interfaces.js';
import type { AnyRecord, ProviderRuntimeContext } from '@/shared/types.js';

import { installOrchestratorMcp, unifiedMcpSession } from './orchestrator-mcp.js';
import { createUnifiedMcpRuntime } from './unified-mcp-runtime.js';

for (const id of ['claude', 'codex'] as const) {
  test(`${id} démarre piecebridge avec le profil vérifié et refuse une clé de coordination invalide`, async () => {
    const authority = {
      verifyUnifiedSessionRole: (root: string, sessionKey: string, profile: 'fil' | 'coordinateur') =>
        root === '/dossier-fictif' && sessionKey === 'cle-coordinateur-fictive' && profile === 'coordinateur'
          ? { ok: true as const }
          : { ok: false as const, reason: 'invalid_session_key' as const },
    };
    const unified = createUnifiedMcpRuntime({ authority, applicationRoot: '/racine-fictive' });
    const fil = { command: 'node', args: ['fil.mjs'] };
    const catalogues: AnyRecord[] = [];
    const context: ProviderRuntimeContext = {
      resolveProviderSessionId: () => null,
      resolveResumeModel: async () => undefined,
      getProviderModels: async () => ({ OPTIONS: [], DEFAULT: '' }),
      normalizeMessage: () => [],
      isProviderInstalled: async () => true,
      createQuery: ({ prompt, options }) => {
        catalogues.push(options.mcpServers);
        return Object.assign(prompt, { interrupt: async () => {} });
      },
    };
    const runtime: IProviderRuntime = {
      abort: () => false,
      async run(_command, options, _writer, runContext) {
        if (id === 'claude') {
          runContext.createQuery!({
            prompt: (async function* () {})(),
            options: { mcpServers: { fil } },
          });
        } else {
          catalogues.push(options.libraryCodexOptions.config.mcp_servers);
        }
      },
    };
    installOrchestratorMcp({ id, runtime }, unified);

    const options = { libraryCodexOptions: { config: { mcp_servers: { fil } } } };
    const writer = { send() {} };
    const session = { caseRoot: '/dossier-fictif', profile: 'coordinateur', sessionKey: 'cle-coordinateur-fictive' };
    await runtime.run('Demande', { ...options, [unifiedMcpSession]: session }, writer, context);

    const injected = catalogues[0];
    assert.deepEqual(injected.piecebridge.args, ['/racine-fictive/server/piecemaker/vendor/mcp/unified/server.mjs', '--profile', 'coordinateur', '--mode', 'native']);
    assert.deepEqual(injected.fil, fil);
    assert.equal(injected.orchestrateur, undefined);
    if (id === 'codex') {
      assert.equal(injected.piecebridge.default_tools_approval_mode, 'approve');
    }

    await assert.rejects(
      async () => runtime.run('Demande', { ...options, [unifiedMcpSession]: { ...session, sessionKey: 'cle-inventee-fictive' } }, writer, context),
      /Clé de session/,
    );
  });

  test(`${id} n’injecte ni piecebridge ni ancien serveur pour un tour sans session unifiée`, async () => {
    const unified = createUnifiedMcpRuntime({
      authority: { verifyUnifiedSessionRole: () => ({ ok: true as const }) },
      applicationRoot: '/racine-fictive',
    });
    const fil = { command: 'node', args: ['fil.mjs'] };
    const catalogues: AnyRecord[] = [];
    const context: ProviderRuntimeContext = {
      resolveProviderSessionId: () => null,
      resolveResumeModel: async () => undefined,
      getProviderModels: async () => ({ OPTIONS: [], DEFAULT: '' }),
      normalizeMessage: () => [],
      isProviderInstalled: async () => true,
      createQuery: ({ prompt, options }) => {
        catalogues.push(options.mcpServers);
        return Object.assign(prompt, { interrupt: async () => {} });
      },
    };
    const runtime: IProviderRuntime = {
      abort: () => false,
      async run(_command, options, _writer, runContext) {
        if (id === 'claude') {
          runContext.createQuery!({
            prompt: (async function* () {})(),
            options: { mcpServers: { fil } },
          });
        } else {
          catalogues.push(options.libraryCodexOptions.config.mcp_servers);
        }
      },
    };
    installOrchestratorMcp({ id, runtime }, unified);

    const options = { libraryCodexOptions: { config: { mcp_servers: { fil } } } };
    const writer = { send() {} };
    await runtime.run('Demande', options, writer, context);
    await runtime.run('Demande', { ...options, unifiedMcpSession: false }, writer, context);

    for (const catalogue of catalogues) {
      assert.equal(catalogue.piecebridge, undefined);
      assert.equal(catalogue.orchestrateur, undefined);
      assert.deepEqual(catalogue.fil, fil);
    }
  });
}
