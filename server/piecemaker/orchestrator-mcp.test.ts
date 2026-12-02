import assert from 'node:assert/strict';
import test from 'node:test';

import type { IProviderRuntime } from '@/shared/interfaces.js';
import type { AnyRecord, ProviderRuntimeContext } from '@/shared/types.js';

import { installOrchestratorMcp, orchestratorMcp } from './orchestrator-mcp.js';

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
