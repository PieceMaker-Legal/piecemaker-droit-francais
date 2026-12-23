import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ToolListChangedNotificationSchema } from '@modelcontextprotocol/sdk/types.js';
import type { CallToolResult, ReadResourceResult } from '@modelcontextprotocol/sdk/types.js';

export const DICTIONNAIRE_JURIDIQUE_URI = 'resource://dictionnaire-juridique';

const DEFAULT_SERVER_SCRIPT = fileURLToPath(new URL('../../piecemaker/vendor/mcp/legifrance/server.mjs', import.meta.url));
const DEFAULT_CALL_TIMEOUT_MS = 300_000;
const CONNECTION_TOOL_NAME = 'connexion';
const STDERR_TAIL_LIMIT = 2000;

export type LegalJsonSchema = {
  type?: string;
  enum?: readonly unknown[];
  items?: LegalJsonSchema;
  minItems?: number;
  minLength?: number;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  properties?: Record<string, LegalJsonSchema>;
  required?: readonly string[];
  additionalProperties?: boolean;
};

export type LegalToolContract = {
  name: string;
  inputSchema: LegalJsonSchema;
};

export type LegalValidation =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; issues: string[] };

export type LegalCallOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
};

export type LegalCallOutcome =
  | { refused: true; reason: 'tool_unavailable'; message: string }
  | { refused: false; result: CallToolResult };

export type LegalAdapterContext = {
  legalServerScript?: string;
  legalCallTimeoutMs?: number;
};

export type LegalAdapter = {
  listTools(options?: LegalCallOptions): Promise<readonly string[]>;
  callLegal(tool: string, args: Record<string, unknown>, options?: LegalCallOptions): Promise<LegalCallOutcome>;
  readDictionnaire(options?: LegalCallOptions): Promise<ReadResourceResult>;
  close(): Promise<void>;
};

type StartupHandle = {
  promise: Promise<Client>;
  transport: StdioClientTransport;
};

const messageOf = (error: unknown): string => error instanceof Error ? error.message : String(error);
const tailSuffix = (tail: string): string => tail ? ` Sortie du moteur : ${tail.trim()}` : '';

function checkValue(schema: LegalJsonSchema | undefined, value: unknown, at: string, issues: string[]): void {
  if (!schema) return;
  if (schema.type) {
    const valid = schema.type === 'string' ? typeof value === 'string'
      : schema.type === 'integer' ? typeof value === 'number' && Number.isInteger(value)
      : schema.type === 'number' ? typeof value === 'number'
      : schema.type === 'boolean' ? typeof value === 'boolean'
      : schema.type === 'array' ? Array.isArray(value)
      : schema.type === 'object' ? typeof value === 'object' && value !== null && !Array.isArray(value)
      : false;
    if (!valid) {
      const expected = schema.type === 'integer' ? 'a whole number'
        : schema.type === 'array' && schema.items?.type === 'string' ? 'an array of strings'
        : `${/^[aeiou]/.test(schema.type) ? 'an' : 'a'} ${schema.type}`;
      issues.push(`${at}: must be ${expected}`);
      return;
    }
  }
  if (schema.enum && !schema.enum.some((candidate) => candidate === value)) {
    issues.push(`${at}: must be one of: ${schema.enum.map(String).join(', ')}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      issues.push(schema.minLength === 1 ? `${at}: must not be empty` : `${at}: must contain at least ${schema.minLength} characters`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      issues.push(`${at}: must match ${schema.pattern}`);
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      issues.push(schema.minItems === 1 ? `${at}: must not be empty` : `${at}: must have at least ${schema.minItems} items`);
    }
    value.forEach((item, index) => checkValue(schema.items, item, `${at}[${index}]`, issues));
  }
  if (typeof value === 'number') {
    const { minimum, maximum } = schema;
    if ((minimum !== undefined && value < minimum) || (maximum !== undefined && value > maximum)) {
      const bound = minimum !== undefined && maximum !== undefined ? `between ${minimum} and ${maximum}`
        : minimum !== undefined ? `at least ${minimum}` : `at most ${maximum}`;
      issues.push(`${at}: must be ${bound}`);
    }
  }
  if (schema.type === 'object' && typeof value === 'object' && value !== null && !Array.isArray(value)) {
    checkObject(schema, value as Record<string, unknown>, at, issues);
  }
}

function checkObject(schema: LegalJsonSchema, value: Record<string, unknown>, at: string, issues: string[]): void {
  const label = (key: string) => at ? `${at}.${key}` : key;
  const properties = schema.properties ?? {};
  for (const key of schema.required ?? []) {
    const type = properties[key]?.type;
    if (!(key in value)) issues.push(`${label(key)}: required ${type === 'integer' ? 'number' : type ?? 'value'}`);
  }
  if (schema.additionalProperties !== true) {
    const unknown = Object.keys(value).filter(key => !(key in properties)).map(label);
    if (unknown.length) {
      const parameters = Object.keys(properties);
      const hint = parameters.length ? `Parameters${at ? ' of ' + at : ''}: ${parameters.join(', ')}`
        : 'This tool takes no parameters. Call it with {}';
      issues.push(`Unknown parameter: ${unknown.join(', ')}. ${hint}`);
    }
  }
  for (const [key, propertySchema] of Object.entries(properties)) {
    if (key in value) checkValue(propertySchema, value[key], label(key), issues);
  }
}

export function validateLegalArguments(contract: LegalToolContract, args: Record<string, unknown>): LegalValidation {
  const issues: string[] = [];
  checkObject(contract.inputSchema, args, '', issues);
  return issues.length === 0 ? { ok: true, value: args } : { ok: false, issues };
}

export function createLegalAdapter(context: LegalAdapterContext = {}): LegalAdapter {
  const serverScript = context.legalServerScript ?? DEFAULT_SERVER_SCRIPT;
  const defaultTimeoutMs = context.legalCallTimeoutMs ?? DEFAULT_CALL_TIMEOUT_MS;
  let closed = false;
  let startup: StartupHandle | null = null;
  let live: Client | null = null;
  let lastExitTail = '';
  let available: ReadonlySet<string> = new Set();
  let refreshPromise: Promise<void> | null = null;

  const refresh = (client: Client): Promise<void> => {
    refreshPromise ??= (async () => {
      const { tools } = await client.listTools();
      available = new Set(tools.map((tool) => tool.name));
    })().finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  };

  const shutdown = async (client: Client): Promise<void> => {
    if (live === client) live = null;
    startup = null;
    await client.close().catch(() => {});
  };

  const abandonStartup = (record: StartupHandle): void => {
    if (startup === record) startup = null;
    void record.transport.close().catch(() => {});
    record.promise.then((started) => {
      if (startup === record) startup = null;
      if (live === started) live = null;
      void started.close().catch(() => {});
    }, () => {});
  };

  const createStartup = (): StartupHandle => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [serverScript],
      env: { ...process.env } as Record<string, string>,
      stderr: 'pipe',
    });
    let tail = '';
    transport.stderr?.on('data', (chunk: Buffer) => {
      tail = `${tail}${chunk.toString('utf8')}`.slice(-STDERR_TAIL_LIMIT);
    });
    const client = new Client({ name: 'piecebridge-legal', version: '0.1.0' });
    client.onclose = () => {
      if (live === client) {
        lastExitTail = tail;
        live = null;
        startup = null;
      }
    };
    client.setNotificationHandler(ToolListChangedNotificationSchema, async () => {
      if (live === client) await refresh(client).catch(() => {});
    });
    const promise = (async () => {
      try {
        await client.connect(transport);
      } catch (error) {
        await transport.close().catch(() => {});
        throw new Error(`Démarrage du moteur Légifrance impossible : ${messageOf(error)}${tailSuffix(tail)}`);
      }
      if (closed) {
        await client.close().catch(() => {});
        throw new Error('Adaptateur légal fermé pendant le démarrage du moteur Légifrance.');
      }
      live = client;
      await refresh(client);
      return client;
    })();
    return { promise, transport };
  };

  const clientFor = (): StartupHandle => {
    startup ??= createStartup();
    return startup;
  };

  const guarded = async <T>(
    label: string,
    run: (client: Client, requestOptions: { signal: AbortSignal; timeout: number }) => Promise<T>,
    options?: LegalCallOptions,
  ): Promise<T> => {
    if (closed) throw new Error('Adaptateur légal fermé : plus aucun appel légal n’est accepté.');
    if (options?.signal?.aborted) throw new Error(`Appel légal ${label} annulé avant tout envoi.`);
    const timeoutMs = options?.timeoutMs ?? defaultTimeoutMs;
    const controller = new AbortController();
    let interruption: string | null = null;
    const timer = setTimeout(() => {
      interruption = `délai de ${timeoutMs} ms dépassé`;
      controller.abort();
    }, timeoutMs);
    const onAbort = () => {
      interruption ??= 'annulation demandée';
      controller.abort();
    };
    options?.signal?.addEventListener('abort', onAbort, { once: true });
    const interruptedMessage = () => `Appel légal ${label} interrompu : ${interruption ?? 'annulation'}. Le processus Légifrance a été fermé, l’appel n’est pas rejoué.`;
    try {
      const record = clientFor();
      const client = await new Promise<Client>((resolve, reject) => {
        let settled = false;
        const onStartupAbort = () => {
          if (settled) return;
          settled = true;
          abandonStartup(record);
          reject(new Error(interruptedMessage()));
        };
        controller.signal.addEventListener('abort', onStartupAbort, { once: true });
        const settle = (action: () => void) => {
          if (settled) return;
          settled = true;
          controller.signal.removeEventListener('abort', onStartupAbort);
          action();
        };
        record.promise.then((started) => {
          settle(() => {
            if (controller.signal.aborted) {
              abandonStartup(record);
              reject(new Error(interruptedMessage()));
              return;
            }
            resolve(started);
          });
        }, (error) => {
          if (startup === record) startup = null;
          settle(() => reject(error));
        });
      });
      try {
        const output = await run(client, { signal: controller.signal, timeout: timeoutMs + 1000 });
        if (controller.signal.aborted) {
          throw new Error(`Appel légal ${label} interrompu : ${interruption ?? 'annulation'}.`);
        }
        return output;
      } catch (error) {
        if (interruption || controller.signal.aborted) {
          await shutdown(client);
          throw new Error(interruptedMessage());
        }
        if (!live) throw new Error(`Le moteur juridique s’est arrêté pendant ${label}.${tailSuffix(lastExitTail)}`);
        throw error;
      }
    } finally {
      clearTimeout(timer);
      options?.signal?.removeEventListener('abort', onAbort);
    }
  };

  return {
    async listTools(options) {
      return guarded('tools/list', async (client, requestOptions) => {
        const { tools } = await client.listTools(undefined, requestOptions);
        available = new Set(tools.map((tool) => tool.name));
        return [...available];
      }, options);
    },
    async callLegal(tool, args, options) {
      return guarded(tool, async (client, requestOptions) => {
        if (!available.has(tool)) {
          return {
            refused: true as const,
            reason: 'tool_unavailable' as const,
            message: `${tool} is not available. The PISTE connection is not set up or the tool was removed. Use legal.connexion.`,
          };
        }
        const result = await client.callTool({ name: tool, arguments: args }, undefined, requestOptions) as CallToolResult;
        if (tool === CONNECTION_TOOL_NAME) await refresh(client).catch(() => {});
        return { refused: false as const, result };
      }, options);
    },
    async readDictionnaire(options) {
      return guarded(DICTIONNAIRE_JURIDIQUE_URI, (client, requestOptions) =>
        client.readResource({ uri: DICTIONNAIRE_JURIDIQUE_URI }, requestOptions), options);
    },
    async close() {
      closed = true;
      const pending = startup;
      const client = live;
      live = null;
      startup = null;
      await Promise.all([
        client ? client.close().catch(() => {}) : undefined,
        pending ? pending.transport.close().catch(() => {}) : undefined,
        pending ? pending.promise.then(async (started) => {
          await started.close().catch(() => {});
        }, () => {}) : undefined,
      ]);
    },
  };
}
