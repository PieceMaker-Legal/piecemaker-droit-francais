import { AsyncLocalStorage } from 'node:async_hooks';

import type { providerRuntimeService } from '@/modules/providers/index.js';

export const providers = ['codex', 'claude', 'mistral'] as const;
export type Provider = typeof providers[number];

function createProviderSessions() {
  const active = new Map<Provider, string>();
  const pinned = new Map<string, string | undefined>();
  const context = new AsyncLocalStorage<{ provider: Provider; file?: string }>();
  function current(provider: Provider) {
    const session = context.getStore();
    return session?.provider === provider ? session.file : active.get(provider);
  }
  function install(runtime: Pick<typeof providerRuntimeService, 'run'>) {
    const run = runtime.run.bind(runtime);
    runtime.run = (provider, command, options, writer) => {
      if (provider !== 'codex' && provider !== 'claude' && provider !== 'mistral') return run(provider, command, options, writer);
      const key = `${provider}:${options.sessionId}`;
      if (options.sessionId && !pinned.has(key)) pinned.set(key, active.get(provider));
      const file = options.sessionId ? pinned.get(key) : active.get(provider);
      return context.run({ provider, file }, () => run(provider, command, options, writer));
    };
  }
  return { active, current, install };
}

export const providerSessions = createProviderSessions();

export function providerEnvironment(environment: NodeJS.ProcessEnv) {
  return new Proxy(environment, {
    get(target, key) {
      if (key === 'CLAUDE_CLI_PATH') return target.CLAUDE_CLI_PATH || providerSessions.current('claude');
      return Reflect.get(target, key);
    },
    set(target, key, value) {
      return Reflect.set(target, key, value);
    },
    deleteProperty(target, key) {
      return Reflect.deleteProperty(target, key);
    },
  });
}
