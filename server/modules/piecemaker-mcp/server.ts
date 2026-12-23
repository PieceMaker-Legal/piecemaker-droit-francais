import { pathToFileURL } from 'node:url';

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ErrorCode, ListToolsRequestSchema, McpError } from '@modelcontextprotocol/sdk/types.js';
import type { CallToolResult, Tool } from '@modelcontextprotocol/sdk/types.js';

import { describeOpenPanels } from '../../piecemaker/vendor/mcp/piecemaker/volets-ouverts.mjs';
import { findOperation } from './catalogue.js';
import { describeOperations, operationAnnotations, operationDescription, operationInputSchema, searchOperations } from './discovery.js';
import { createDispatchSession, unknownParameterMessage } from './dispatch.js';
import type { DispatchSessionContext } from './dispatch.js';
import { UNIFIED_SERVER_NAME } from './identity.js';
import type { DispatchMode, MetaOperationId } from './identity.js';
import { getProfileOperations } from './profiles.js';
import type { ExecutionProfile } from './profiles.js';

export const UNIFIED_SERVER_VERSION = '0.1.0';

export type UnifiedServerMode = 'native' | 'compact';

export type UnifiedServer = {
  server: Server;
  close(): Promise<void>;
};

export type UnifiedServerLaunch = {
  argv?: readonly string[];
  env?: Record<string, string | undefined>;
  context?: Omit<Partial<DispatchSessionContext>, 'profile'>;
};

const EXECUTION_PROFILES: readonly ExecutionProfile[] = ['dossier', 'fil', 'coordinateur'];
const SERVER_MODES: readonly UnifiedServerMode[] = ['native', 'compact'];
const LEGAL_READER_TOOLS = ['consulter_article', 'consulter_decision'] as const;
const READ_ONLY_ANNOTATIONS = { readOnlyHint: true };

const COMPACT_OPERATION_PROPERTY = {
  type: 'string',
  minLength: 1,
  description: 'Identifiant de l’opération à appeler, tel que renvoyé par pm_search ou pm_describe.',
};

const COMPACT_ARGUMENTS_PROPERTY = {
  type: 'object',
  description: 'Arguments de l’opération, validés par son contrat exact.',
  additionalProperties: true,
};

const PM_SEARCH_DESCRIPTION = 'Recherche locale, sans réseau, parmi les opérations disponibles pour le profil de la session : renvoie au plus huit opérations avec leur identifiant, leur description et leur classification (read ou act). Passe le next_cursor renvoyé dans cursor pour lire la page suivante, puis demande le contrat exact avec pm_describe.';

const PM_SEARCH_SCHEMA: Tool['inputSchema'] = {
  type: 'object',
  properties: {
    query: { type: 'string', minLength: 1, description: 'Mots recherchés dans les identifiants et les descriptions des opérations.' },
    limit: { type: 'integer', minimum: 1, maximum: 8, description: 'Nombre de résultats demandés, de 1 à 8 ; cinq par défaut.' },
    cursor: { type: 'string', minLength: 1, description: 'Curseur next_cursor de la page précédente, absent pour la première page.' },
  },
  required: ['query'],
  additionalProperties: false,
};

const PM_DESCRIBE_DESCRIPTION = 'Restitue le contrat exact d’une à trois opérations connues de pm_search : description, classification (read ou act) et schéma d’entrée. Une opération inconnue ou interdite pour le profil de la session est renvoyée disponible: false, sans son contrat.';

const PM_DESCRIBE_SCHEMA: Tool['inputSchema'] = {
  type: 'object',
  properties: {
    operations: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'string', minLength: 1 }, description: 'Identifiants des opérations à décrire, de un à trois.' },
  },
  required: ['operations'],
  additionalProperties: false,
};

const PM_READ_DESCRIPTION = 'Appelle en lecture seule l’opération demandée : refuse toute opération classifiée act et toute opération interdite pour le profil de la session. Utilise pm_act pour agir.';

const PM_ACT_DESCRIPTION = 'Appelle en action l’opération demandée, y compris une opération classifiée act : refuse toute opération interdite pour le profil de la session.';

const COMPACT_CALL_SCHEMA: Tool['inputSchema'] = {
  type: 'object',
  properties: {
    operation: COMPACT_OPERATION_PROPERTY,
    args: COMPACT_ARGUMENTS_PROPERTY,
  },
  required: ['operation', 'args'],
  additionalProperties: false,
};

function callArguments(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
}

function parseCompactArguments(args: Record<string, unknown>): { ok: true; operation: string; arguments: Record<string, unknown> } | { ok: false; message: string } {
  const unknownKey = Object.keys(args).find((key) => key !== 'operation' && key !== 'args');
  if (unknownKey) return { ok: false, message: `Paramètre inconnu : ${unknownKey}.` };
  const operation = typeof args.operation === 'string' && args.operation.trim() ? args.operation.trim() : null;
  if (!operation) return { ok: false, message: 'operation : identifiant de l’opération à appeler, obligatoire.' };
  const operationArguments = args.args;
  if (!operationArguments || typeof operationArguments !== 'object' || Array.isArray(operationArguments)) {
    return { ok: false, message: 'args : arguments de l’opération, objet obligatoire.' };
  }
  return { ok: true, operation, arguments: operationArguments as Record<string, unknown> };
}

export function createUnifiedServer(options: { mode?: UnifiedServerMode; context: DispatchSessionContext }): UnifiedServer {
  const mode = options.mode ?? 'native';
  const session = createDispatchSession(options.context);
  const server = new Server({ name: UNIFIED_SERVER_NAME, version: UNIFIED_SERVER_VERSION }, { capabilities: { tools: {} } });
  const handlers = new Map<string, (args: Record<string, unknown>) => Promise<CallToolResult>>();

  const refusalResult = (message: string): CallToolResult => ({ content: [{ type: 'text', text: message }], isError: true });
  const jsonResult = (payload: unknown): CallToolResult => ({ content: [{ type: 'text', text: JSON.stringify(payload) }] });

  const dispatchCall = async (
    callMode: DispatchMode,
    operationId: string,
    args: Record<string, unknown>,
    meta: MetaOperationId | null,
  ): Promise<CallToolResult> => {
    const outcome = await session.call(callMode, operationId, args, { meta });
    return outcome.refused ? refusalResult(outcome.message) : outcome.result;
  };

  const tools: Tool[] = [];
  if (mode === 'native') {
    for (const operation of getProfileOperations(options.context.profile)) {
      tools.push({
        name: operation.id,
        description: operationDescription(operation),
        inputSchema: operationInputSchema(operation),
        annotations: operationAnnotations(operation),
      });
      handlers.set(operation.id, (args) =>
        dispatchCall(operation.classification === 'read' ? 'read' : 'act', operation.id, args, null));
    }
  } else {
    tools.push(
      { name: 'pm_search', description: PM_SEARCH_DESCRIPTION, inputSchema: PM_SEARCH_SCHEMA, annotations: READ_ONLY_ANNOTATIONS },
      { name: 'pm_describe', description: PM_DESCRIBE_DESCRIPTION, inputSchema: PM_DESCRIBE_SCHEMA, annotations: READ_ONLY_ANNOTATIONS },
      { name: 'pm_read', description: PM_READ_DESCRIPTION, inputSchema: COMPACT_CALL_SCHEMA, annotations: READ_ONLY_ANNOTATIONS },
      { name: 'pm_act', description: PM_ACT_DESCRIPTION, inputSchema: COMPACT_CALL_SCHEMA },
    );
    handlers.set('pm_search', async (args) => {
      const outcome = searchOperations(options.context.profile, args);
      if (!outcome.ok) throw new McpError(ErrorCode.InvalidParams, outcome.message);
      return jsonResult({ results: outcome.results, next_cursor: outcome.nextCursor });
    });
    handlers.set('pm_describe', async (args) => {
      const outcome = describeOperations(options.context.profile, args);
      if (!outcome.ok) throw new McpError(ErrorCode.InvalidParams, outcome.message);
      return jsonResult({ operations: outcome.operations });
    });
    const compactCall = (callMode: DispatchMode, meta: MetaOperationId) => async (args: Record<string, unknown>) => {
      const parsed = parseCompactArguments(args);
      if (!parsed.ok) throw new McpError(ErrorCode.InvalidParams, parsed.message);
      return dispatchCall(callMode, parsed.operation, parsed.arguments, meta);
    };
    handlers.set('pm_read', compactCall('read', 'pm_read'));
    handlers.set('pm_act', compactCall('act', 'pm_act'));
    for (const reader of LEGAL_READER_TOOLS) {
      const operation = findOperation(`legal.${reader}`);
      if (!operation) continue;
      tools.push({
        name: reader,
        description: operationDescription(operation),
        inputSchema: operationInputSchema(operation),
        annotations: operationAnnotations(operation),
      });
      handlers.set(reader, (args) => dispatchCall('read', operation.id, args, null));
    }
  }

  if (options.context.profile !== 'coordinateur') {
    tools.push({
      name: 'volets_ouverts',
      description: 'List the tabs and panels open beside the chat for the case folder of this session. Show the displayed document and the last panel or document opened.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: READ_ONLY_ANNOTATIONS,
    });
    handlers.set('volets_ouverts', async (args) => {
      const keys = Object.keys(args);
      if (keys.length) return refusalResult(`Invalid arguments. ${unknownParameterMessage(keys)}`);
      return { content: [{ type: 'text', text: describeOpenPanels(options.context.caseRoot) }] };
    });
  }

  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools }));
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const handler = handlers.get(request.params.name);
    if (!handler) throw new McpError(ErrorCode.InvalidParams, `Outil inconnu : ${request.params.name}.`);
    return handler(callArguments(request.params.arguments));
  });

  let closed = false;
  return {
    server,
    async close() {
      if (closed) return;
      closed = true;
      await server.close().catch(() => {});
      await session.close();
    },
  };
}

function parseLaunchConfiguration(
  argv: readonly string[],
  env: Record<string, string | undefined>,
): { ok: true; profile: ExecutionProfile; mode: UnifiedServerMode } | { ok: false; message: string } {
  let profile = (env.PIECEBRIDGE_PROFILE ?? '').trim();
  let mode = (env.PIECEBRIDGE_MODE ?? '').trim();
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    const value = argv[index + 1];
    if (argument === '--profile') {
      if (!value) return { ok: false, message: '--profile attend une valeur : dossier, fil ou coordinateur.' };
      profile = value.trim();
      index++;
    } else if (argument === '--mode') {
      if (!value) return { ok: false, message: '--mode attend une valeur : native ou compact.' };
      mode = value.trim();
      index++;
    } else {
      return { ok: false, message: `Argument de lancement inconnu : ${argument}.` };
    }
  }
  if (!profile) profile = 'dossier';
  if (!mode) mode = 'native';
  if (!(EXECUTION_PROFILES as readonly string[]).includes(profile)) {
    return { ok: false, message: `Profil inconnu : « ${profile} ». Profils acceptés : dossier, fil, coordinateur.` };
  }
  if (!(SERVER_MODES as readonly string[]).includes(mode)) {
    return { ok: false, message: `Mode inconnu : « ${mode} ». Modes acceptés : native, compact.` };
  }
  return { ok: true, profile: profile as ExecutionProfile, mode: mode as UnifiedServerMode };
}

export async function runUnifiedServer(launch: UnifiedServerLaunch = {}): Promise<void> {
  const configuration = parseLaunchConfiguration(launch.argv ?? process.argv.slice(2), launch.env ?? process.env);
  if (!configuration.ok) {
    console.error(`[${UNIFIED_SERVER_NAME}] ${configuration.message}`);
    process.exitCode = 1;
    return;
  }
  const context: DispatchSessionContext = { caseRoot: process.cwd(), ...launch.context, profile: configuration.profile };
  const unified = createUnifiedServer({ mode: configuration.mode, context });
  const transport = new StdioServerTransport();
  await unified.server.connect(transport);
  console.error(`[${UNIFIED_SERVER_NAME}] serveur démarré : mode ${configuration.mode}, profil ${configuration.profile}.`);
  await new Promise<void>((resolve) => {
    unified.server.onclose = () => {
      void unified.close().then(resolve, resolve);
    };
    process.stdin.once('end', () => {
      void unified.server.close();
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runUnifiedServer();
}
