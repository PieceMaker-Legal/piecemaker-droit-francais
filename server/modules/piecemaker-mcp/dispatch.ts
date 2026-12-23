import { reviewQuestionKeys } from '../../../plugins/piecemaker-tabular-review/src/server/column-questions.js';
import { z } from 'zod';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import type { Operation } from './catalogue.js';
import { operationInputSchema } from './discovery.js';
import { identityOfOperation, META_OPERATION_IDS } from './identity.js';
import type { CallIdentity, CallIdentityContext, DispatchMode, MetaOperationId } from './identity.js';
import { createLegalAdapter, validateLegalArguments } from './legal-adapter.js';
import type { LegalAdapter, LegalAdapterContext, LegalToolContract } from './legal-adapter.js';
import { createNodeAdapter } from './node-adapters.js';
import type { NodeAdapter, NodeAdapterContext, NodeEngineName } from './node-adapters.js';
import { resolveOperation } from './profiles.js';
import type { ExecutionProfile } from './profiles.js';

export type DispatchCallOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
  meta?: MetaOperationId | null;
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
  | { refused: false; result: CallToolResult; identity: CallIdentity };

export type DispatchSessionContext = NodeAdapterContext & LegalAdapterContext & {
  profile: ExecutionProfile;
  subagent?: string | null;
  chat?: string | null;
  turn?: string | null;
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

type ParameterSchema = { properties?: Record<string, ParameterSchema>; items?: ParameterSchema; minimum?: number; maximum?: number };

function parameterSchema(operation: Operation, parts: readonly PropertyKey[]) {
  let schema = operationInputSchema(operation) as ParameterSchema;
  for (const part of parts) {
    schema = (typeof part === 'number' ? schema.items : schema.properties?.[String(part)]) ?? {};
  }
  return schema;
}

const argumentError = (operation: Operation): z.core.$ZodErrorMap => issue => {
  if ((issue.code === 'too_small' || issue.code === 'too_big') && issue.origin === 'number' && issue.inclusive) {
    const { minimum, maximum } = parameterSchema(operation, issue.path?.[0] === 'args' ? issue.path.slice(1) : issue.path ?? []);
    if (minimum != null && maximum != null && minimum !== Number.MIN_SAFE_INTEGER && maximum !== Number.MAX_SAFE_INTEGER) {
      return `must be between ${minimum} and ${maximum}`;
    }
    return issue.code === 'too_small' ? `must be at least ${issue.minimum}` : `must be at most ${issue.maximum}`;
  }
  if (issue.code === 'too_small' && issue.minimum === 1 && (issue.origin === 'string' || (issue.origin === 'array' && !issue.exact))) return 'must not be empty';
  if ((issue.code === 'too_small' || issue.code === 'too_big') && issue.origin === 'array') {
    const count = issue.code === 'too_small' ? issue.minimum : issue.maximum;
    const constraint = issue.exact ? 'exactly' : issue.code === 'too_small' ? 'at least' : 'at most';
    return `must have ${constraint} ${count} ${count === 1 ? 'item' : 'items'}`;
  }
  if (issue.code === 'too_big' && issue.origin === 'string') {
    return `must be at most ${issue.maximum} characters`;
  }
  if (issue.code === 'too_small' && issue.origin === 'string') {
    return `must contain at least ${issue.minimum} characters`;
  }
  if (issue.code === 'invalid_value' && issue.inst instanceof z.ZodEnum) return issue.input === undefined ? 'required string' : `must be one of: ${issue.values.join(', ')}`;
  if (issue.code !== 'invalid_type') return;
  if (issue.expected === 'record') return issue.input === undefined ? 'required object' : 'must be an object';
  if (issue.input === undefined) return `required ${issue.expected}`;
  if (issue.inst instanceof z.ZodNumber && issue.inst.isInt) {
    if (typeof issue.input === 'number') return 'must be a whole number';
    const type = issue.input === null ? 'null' : Array.isArray(issue.input) ? 'an array'
      : typeof issue.input === 'object' ? 'an object' : `a ${typeof issue.input}`;
    return `must be a whole number, not ${type}`;
  }
  if (issue.inst instanceof z.ZodArray) {
    const item = issue.inst.element._zod.def.type;
    const type = item === 'record' ? 'object' : item;
    return ['string', 'number', 'boolean', 'object', 'array'].includes(type) ? `must be an array of ${type}s` : 'must be an array';
  }
  return `must be ${/^[aeiou]/.test(issue.expected) ? 'an' : 'a'} ${issue.expected}`;
};

export function unknownParameterMessage(keys: string[], parameters: string[] = [], path = ''): string {
  const message = `Unknown parameter: ${keys.join(', ')}.`;
  if (path) return parameters.length ? `${message} Parameters of ${path}: ${parameters.join(', ')}.` : message;
  return parameters.length
    ? `${message} Parameters: ${parameters.join(', ')}.`
    : `${message} This tool takes no parameters. Call it with {}.`;
}

function invalidArguments(error: z.ZodError, operation: Operation): DispatchOutcome {
  const details = error.issues.map(issue => {
    const parts = issue.path[0] === 'args' ? issue.path.slice(1) : issue.path;
    const path = parts.map((part, index) => typeof part === 'number' ? `[${part}]` : `${index ? '.' : ''}${String(part)}`).join('');
    if (issue.code === 'unrecognized_keys') {
      const keys = issue.keys.map(key => path ? `${path}.${key}` : key);
      if (operation.id === 'features.tabular_review.add_columns' && parts[0] === 'questions') {
        return `Unknown parameter: ${keys.join(', ')}. Expected keys: ${reviewQuestionKeys}.`;
      }
      const parameters = Object.keys(parameterSchema(operation, parts).properties ?? {});
      return unknownParameterMessage(keys, parameters, path);
    }
    return `${path ? path + ': ' : ''}${issue.message}.`;
  });
  return refusal('invalid_arguments', `Invalid arguments. ${details.join(' ')}`);
}

function engineFailure(error: unknown, identity: CallIdentity): DispatchOutcome {
  const message = error instanceof Error ? error.message : String(error);
  return { refused: false, result: { content: [{ type: 'text', text: message }], isError: true }, identity };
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

  const identityContextOf = (options?: DispatchCallOptions): CallIdentityContext => ({
    subagent: context.subagent ?? null,
    chat: context.chat ?? null,
    turn: context.turn ?? null,
    meta: options?.meta ?? null,
  });

  return {
    async call(mode, operationId, args, options) {
      if (closed) return refusal('session_closed', `The session is closed. Cannot call ${operationId}.`);
      if ((META_OPERATION_IDS as readonly string[]).includes(operationId)) {
        return refusal('meta_operation', `A meta-tool cannot call ${operationId}.`);
      }
      const access = resolveOperation(context.profile, operationId);
      if (!access.allowed) {
        return refusal(access.reason, `Profile ${context.profile} cannot call ${operationId}. ${access.reason}.`);
      }
      const { operation } = access;
      if (mode === 'read' && operation.classification === 'action') {
        return refusal('read_only', `Use pm_act for ${operationId}.`);
      }
      if (typeof args !== 'object' || args === null || Array.isArray(args)) {
        return refusal('invalid_arguments', 'Supply arguments as an object.');
      }
      const reserved = reservedKeysOf(operation).find((key) => key in args);
      if (reserved) {
        return refusal('session_parameter', `The session sets ${reserved}. Omit this parameter.`);
      }
      if (operation.origin.server === 'legifrance') {
        const validated = validateLegalArguments(operation.contract as LegalToolContract, args);
        if (!validated.ok) return refusal('invalid_arguments', `Invalid arguments. ${validated.issues.join('. ')}.`);
        const identity = identityOfOperation(operation, args, identityContextOf(options));
        try {
          const outcome = await (legal ??= createLegalAdapter(context)).callLegal(operation.origin.tool, validated.value, options);
          if (outcome.refused) return refusal(outcome.reason, outcome.message);
          return { refused: false, result: outcome.result, identity };
        } catch (error) {
          return engineFailure(error, identity);
        }
      }
      if (operation.origin.server === 'features' || operation.origin.server === 'artifacts') {
        if ('action' in operation.origin.fixedParameters && 'action' in args) {
          return refusal('fixed_parameter', `${operationId} sets action. Omit this parameter.`);
        }
        const contract = operation.contract as CompositeToolContract;
        const parsed = z.strictObject(contract.inputSchema).safeParse(runInput(operation, args), { error: argumentError(operation) });
        if (!parsed.success) return invalidArguments(parsed.error, operation);
        const identity = identityOfOperation(operation, args, identityContextOf(options));
        try {
          const result = await adapterOf(operation.origin.server).callTool(operation.origin.tool, parsed.data);
          return { refused: false, result, identity };
        } catch (error) {
          return engineFailure(error, identity);
        }
      }
      const contract = operation.contract as RelayToolContract;
      const parsed = z.strictObject({ session_key: z.string().min(1), ...contract[1] }).safeParse(args, { error: argumentError(operation) });
      if (!parsed.success) return invalidArguments(parsed.error, operation);
      const identity = identityOfOperation(operation, args, identityContextOf(options));
      try {
        const result = await adapterOf(operation.origin.server).callTool(operation.origin.tool, parsed.data);
        return { refused: false, result, identity };
      } catch (error) {
        return engineFailure(error, identity);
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
