import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import type { Operation } from './catalogue.js';
import { createLegalAdapter, validateLegalArguments } from './legal-adapter.js';
import type { LegalAdapter, LegalAdapterContext, LegalToolContract } from './legal-adapter.js';
import { createNodeAdapter } from './node-adapters.js';
import type { NodeAdapter, NodeAdapterContext, NodeEngineName } from './node-adapters.js';
import { resolveOperation } from './profiles.js';
import type { ExecutionProfile } from './profiles.js';

export const META_OPERATION_IDS = ['pm_search', 'pm_describe', 'pm_read', 'pm_act'] as const;

export type DispatchMode = 'read' | 'act';

export type DispatchCallOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
};

export type DispatchRefusalReason =
  | 'unknown_operation'
  | 'unclassified_operation'
  | 'profile_forbidden'
  | 'meta_operation'
  | 'read_only'
  | 'fixed_parameter'
  | 'session_parameter'
  | 'invalid_arguments'
  | 'tool_unavailable'
  | 'session_closed';

export type DispatchOutcome =
  | { refused: true; reason: DispatchRefusalReason; message: string }
  | { refused: false; result: CallToolResult };

export type DispatchSessionContext = NodeAdapterContext & LegalAdapterContext & {
  profile: ExecutionProfile;
};

export type DispatchSession = {
  call(mode: DispatchMode, operationId: string, args: Record<string, unknown>, options?: DispatchCallOptions): Promise<DispatchOutcome>;
  close(): Promise<void>;
};

const RESERVED_CONTEXT_KEYS = ['dossier', 'root'];
const relayOperation = (operation: Operation): boolean =>
  operation.origin.server === 'fil' || operation.origin.server === 'orchestrateur';
const reservedKeysOf = (operation: Operation): readonly string[] =>
  relayOperation(operation)
    ? RESERVED_CONTEXT_KEYS
    : [...RESERVED_CONTEXT_KEYS, 'session_key'].filter((key) => !(key in (operation.contract as CompositeToolContract).inputSchema));

type CompositeToolContract = { inputSchema: Record<string, z.ZodType> };
type RelayToolContract = [description: string, fields: Record<string, z.ZodType>];

function refusal(reason: DispatchRefusalReason, message: string): DispatchOutcome {
  return { refused: true, reason, message };
}

function invalidArguments(error: z.ZodError): DispatchOutcome {
  const details = error.issues.map((issue) => `${issue.path.join('.') || '(racine)'} : ${issue.message}`).join(' ; ');
  return refusal('invalid_arguments', `Arguments refusés par le contrat : ${details}`);
}

function engineFailure(error: unknown): DispatchOutcome {
  const message = error instanceof Error ? error.message : String(error);
  return { refused: false, result: { content: [{ type: 'text', text: message }], isError: true } };
}

function runInput(operation: Operation, args: Record<string, unknown>): Record<string, unknown> {
  const fixed = operation.origin.fixedParameters as { feature?: unknown; command?: unknown };
  if (typeof fixed.feature === 'string' && typeof fixed.command === 'string') {
    return { action: 'run', name: fixed.feature, command: fixed.command, args: { ...args } };
  }
  return { ...args, action: operation.origin.action };
}

export function createDispatchSession(context: DispatchSessionContext): DispatchSession {
  const adapters = new Map<NodeEngineName, NodeAdapter>();
  let legal: LegalAdapter | null = null;
  let closed = false;

  const adapterOf = (engine: NodeEngineName): NodeAdapter => {
    const existing = adapters.get(engine);
    if (existing) return existing;
    const adapter = createNodeAdapter(engine, context);
    adapters.set(engine, adapter);
    return adapter;
  };

  return {
    async call(mode, operationId, args, options) {
      if (closed) return refusal('session_closed', `Session fermée : ${operationId} n’est plus accepté.`);
      if ((META_OPERATION_IDS as readonly string[]).includes(operationId)) {
        return refusal('meta_operation', `Un méta-outil ne peut pas appeler ${operationId}.`);
      }
      const access = resolveOperation(context.profile, operationId);
      if (!access.allowed) {
        return refusal(access.reason, `Opération ${operationId} refusée pour le profil ${context.profile} : ${access.reason}.`);
      }
      const { operation } = access;
      if (mode === 'read' && operation.classification === 'action') {
        return refusal('read_only', `pm_read refuse l’action ${operationId} : utiliser pm_act.`);
      }
      if (typeof args !== 'object' || args === null || Array.isArray(args)) {
        return refusal('invalid_arguments', 'Les arguments doivent être un objet.');
      }
      const reserved = reservedKeysOf(operation).find((key) => key in args);
      if (reserved) {
        return refusal('session_parameter', `L’argument ${reserved} est fixé par la session et ne peut pas être fourni.`);
      }
      if (operation.origin.server === 'legifrance') {
        const validated = validateLegalArguments(operation.contract as LegalToolContract, args);
        if (!validated.ok) return refusal('invalid_arguments', `Arguments refusés par le contrat : ${validated.issues.join(' ; ')}`);
        try {
          const outcome = await (legal ??= createLegalAdapter(context)).callLegal(operation.origin.tool, validated.value, options);
          if (outcome.refused) return refusal(outcome.reason, outcome.message);
          return { refused: false, result: outcome.result };
        } catch (error) {
          return engineFailure(error);
        }
      }
      if (operation.origin.server === 'features' || operation.origin.server === 'artifacts') {
        if ('action' in operation.origin.fixedParameters && 'action' in args) {
          return refusal('fixed_parameter', `L’argument action de ${operationId} est fixé par l’opération.`);
        }
        const contract = operation.contract as CompositeToolContract;
        const parsed = z.strictObject(contract.inputSchema).safeParse(runInput(operation, args));
        if (!parsed.success) return invalidArguments(parsed.error);
        try {
          const result = await adapterOf(operation.origin.server).callTool(operation.origin.tool, parsed.data);
          return { refused: false, result };
        } catch (error) {
          return engineFailure(error);
        }
      }
      const contract = operation.contract as RelayToolContract;
      const parsed = z.strictObject({ session_key: z.string().min(1), ...contract[1] }).safeParse(args);
      if (!parsed.success) return invalidArguments(parsed.error);
      try {
        const result = await adapterOf(operation.origin.server).callTool(operation.origin.tool, parsed.data);
        return { refused: false, result };
      } catch (error) {
        return engineFailure(error);
      }
    },
    async close() {
      closed = true;
      const open = [...adapters.values()];
      adapters.clear();
      const openLegal = legal;
      legal = null;
      await Promise.all([...open.map((adapter) => adapter.close()), openLegal ? openLegal.close() : undefined]);
    },
  };
}
