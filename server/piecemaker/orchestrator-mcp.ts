import { query, type SDKUserMessage } from '@anthropic-ai/claude-agent-sdk';
import type { CodexOptions } from '@openai/codex-sdk';

import type { IProvider } from '@/shared/interfaces.js';

import { vendorMcpServer } from './mcp-declaration.js';

export const orchestratorMcp = Symbol('orchestratorMcp');

export function installOrchestratorMcp(provider: Pick<IProvider, 'id' | 'runtime'>) {
  const run = provider.runtime.run.bind(provider.runtime);
  provider.runtime.run = (command, options, writer, context) => {
    if (!Object.hasOwn(options, orchestratorMcp)) return run(command, options, writer, context);

    const { command: executable, args, env } = vendorMcpServer('orchestrateur');
    if (provider.id === 'claude') {
      return run(command, options, writer, {
        ...context,
        createQuery: ({ prompt, options: sdkOptions }) => (context.createQuery ?? query)({
          prompt: prompt as AsyncIterable<SDKUserMessage>,
          options: {
            ...sdkOptions,
            mcpServers: { ...sdkOptions.mcpServers, orchestrateur: { command: executable, args, env } },
          },
        }),
      });
    }
    const codexOptions: CodexOptions = options.libraryCodexOptions ?? {};
    const config = codexOptions.config ?? {};
    return run(command, {
      ...options,
      libraryCodexOptions: {
        ...codexOptions,
        config: {
          ...config,
          mcp_servers: {
            ...(config.mcp_servers as CodexOptions['config']),
            orchestrateur: { command: executable, args, ...(env ? { env } : {}), enabled: true, default_tools_approval_mode: 'approve' },
          },
        },
      },
    }, writer, context);
  };
}
