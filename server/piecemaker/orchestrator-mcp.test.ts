import assert from 'node:assert/strict';
import test from 'node:test';

import type { IProviderRuntime } from '@/shared/interfaces.js';
import type { AnyRecord, ProviderRuntimeContext } from '@/shared/types.js';

import { installOrchestratorMcp, orchestratorMcp, unifiedMcpSession } from './orchestrator-mcp.js';
import { createUnifiedMcpRuntime } from './unified-mcp-runtime.js';

for (const id of ['claude', 'codex'] as const) {
  test(`${id} réserve le MCP orchestrateur aux tours du coordinateur`, async () => {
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
    installOrchestratorMcp({ id, runtime });

    const options = { libraryCodexOptions: { config: { mcp_servers: { fil } } } };
    const writer = { send() {} };
    await runtime.run('Demande', { ...options, [orchestratorMcp]: true }, writer, context);
    await runtime.run('Demande', { ...options, orchestratorMcp: true }, writer, context);

    const coordinateur = catalogues[0];
    assert.match(coordinateur.orchestrateur.args[0], /mcp[\\/]orchestrateur[\\/]server\.mjs$/);
    assert.deepEqual(coordinateur.fil, fil);
    assert.deepEqual(catalogues[1], { fil });
  });
}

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

    await runtime.run('Demande', { ...options, [orchestratorMcp]: true }, writer, context);
    const historique = catalogues.at(-1)!;
    assert.match(historique.orchestrateur.args[0], /mcp[\\/]orchestrateur[\\/]server\.mjs$/);
    assert.equal(historique.piecebridge, undefined);
  });
}
