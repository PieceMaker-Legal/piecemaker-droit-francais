import { catalogue, findOperation } from './catalogue.js';
import type { Operation, OperationClassification, OperationOrigin } from './catalogue.js';

export const UNIFIED_SERVER_NAME = 'piecebridge';
export const META_OPERATION_IDS = ['pm_search', 'pm_describe', 'pm_read', 'pm_act'] as const;
export type MetaOperationId = (typeof META_OPERATION_IDS)[number];
export type DispatchMode = 'read' | 'act';

const HISTORICAL_SERVERS = ['legifrance', 'features', 'artifacts', 'fil', 'orchestrateur'] as const;
const COMPACT_OPERATION_KEY = 'operation';
const COMPACT_ARGUMENTS_KEY = 'args';
const LEGAL_SEARCH_TOOL = /^Search_/;
const LEGAL_READER_TOOLS = new Set(['consulter_article', 'consulter_decision']);
const SOURCE_ID = /^[A-Za-z0-9_-]{1,80}$/;
const VIBE_SERVER_NAME = new RegExp(`^(?:mcp_)?(${[...HISTORICAL_SERVERS, UNIFIED_SERVER_NAME].join('|')})[._](.+)$`, 'i');

export type CallIdentityContext = {
  meta?: MetaOperationId | null;
  subagent?: string | null;
  chat?: string | null;
  turn?: string | null;
};

export type CallIdentity = {
  operationId: string;
  server: OperationOrigin['server'];
  tool: string;
  action: string;
  fixedParameters: Record<string, unknown>;
  classification: OperationClassification;
  arguments: Record<string, unknown>;
  meta: MetaOperationId | null;
  subagent: string | null;
  chat: string | null;
  turn: string | null;
};

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') {
    try { return asRecord(JSON.parse(value)); } catch { return {}; }
  }
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

const optionalText = (value: unknown): string | null => typeof value === 'string' && value ? value : null;

export function parseToolName(toolName: string): { server: string; tool: string } | null {
  const name = String(toolName ?? '');
  if (name.startsWith('mcp__')) {
    const rest = name.slice('mcp__'.length);
    const separator = rest.indexOf('__');
    if (separator <= 0) return null;
    return { server: rest.slice(0, separator), tool: rest.slice(separator + 2) };
  }
  const vibe = VIBE_SERVER_NAME.exec(name);
  return vibe ? { server: vibe[1].toLowerCase(), tool: vibe[2] } : null;
}

const metaOf = (tool: string): MetaOperationId | null =>
  (META_OPERATION_IDS as readonly string[]).includes(tool) ? tool as MetaOperationId : null;

function operationFor(server: string, tool: string, input: Record<string, unknown>): Operation | undefined {
  if (server === UNIFIED_SERVER_NAME) {
    const direct = findOperation(tool);
    if (direct) return direct;
  }
  const action = typeof input.action === 'string' ? input.action : undefined;
  const candidates = catalogue.filter((operation) => operation.origin.server === server && operation.origin.tool === tool
    && (action === undefined || operation.origin.action === action));
  if (candidates.length === 1) return candidates[0];
  const name = optionalText(input.name);
  const command = optionalText(input.command);
  return candidates.find((operation) => operation.origin.fixedParameters.feature === name && operation.origin.fixedParameters.command === command);
}

export function identityOfOperation(operation: Operation, args: Record<string, unknown>, context: CallIdentityContext = {}): CallIdentity {
  return {
    operationId: operation.id,
    server: operation.origin.server,
    tool: operation.origin.tool,
    action: operation.origin.action,
    fixedParameters: { ...operation.origin.fixedParameters },
    classification: operation.classification,
    arguments: { ...args },
    meta: context.meta ?? null,
    subagent: optionalText(context.subagent),
    chat: optionalText(context.chat),
    turn: optionalText(context.turn),
  };
}

function compactIdentity(meta: MetaOperationId, input: Record<string, unknown>, context: CallIdentityContext): CallIdentity | null {
  const operationId = optionalText(input[COMPACT_OPERATION_KEY]);
  if (!operationId) return null;
  const operation = findOperation(operationId);
  if (!operation) return null;
  return identityOfOperation(operation, asRecord(input[COMPACT_ARGUMENTS_KEY]), { ...context, meta });
}

export function resolveCallIdentity(toolName: string, toolInput: unknown, context: CallIdentityContext = {}): CallIdentity | null {
  const name = String(toolName ?? '');
  const input = asRecord(toolInput);
  const bareMeta = metaOf(name);
  if (bareMeta) return compactIdentity(bareMeta, input, context);
  const parsed = parseToolName(name);
  const meta = metaOf(parsed?.tool ?? '');
  if (meta) return compactIdentity(meta, input, context);
  const bareTool = parsed ? undefined : catalogue.filter((operation) => operation.origin.tool === name);
  const operation = parsed
    ? operationFor(parsed.server, parsed.tool, input)
    : bareTool?.length === 1 ? bareTool[0] : undefined;
  if (!operation) return null;
  return identityOfOperation(operation, input, context);
}

export function isLegalSearchIdentity(identity: CallIdentity): boolean {
  return identity.server === 'legifrance' && LEGAL_SEARCH_TOOL.test(identity.tool);
}

export function isLegalReaderIdentity(identity: CallIdentity): boolean {
  return identity.server === 'legifrance' && LEGAL_READER_TOOLS.has(identity.tool);
}

export function isFeatureRunIdentity(identity: CallIdentity): boolean {
  return identity.server === 'features' && identity.tool === 'Feature' && identity.action === 'run';
}

export function legalSourceIdOf(identity: CallIdentity): string | null {
  if (!isLegalReaderIdentity(identity)) return null;
  const id = identity.arguments.text_id ?? identity.arguments.article_id ?? identity.arguments.id;
  return typeof id === 'string' && SOURCE_ID.test(id) ? id : null;
}

export function canonicalHookFields(identity: CallIdentity): Record<string, unknown> {
  return {
    canonical_operation: identity.operationId,
    canonical_server: identity.server,
    canonical_tool: identity.tool,
    canonical_action: identity.action,
    canonical_classification: identity.classification,
    canonical_arguments: identity.arguments,
  };
}
