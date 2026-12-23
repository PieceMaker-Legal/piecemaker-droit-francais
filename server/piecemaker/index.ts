import { open, stat, type FileHandle } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

import express from 'express';
import type { Router } from 'express';

import { createMappingReview } from '@/modules/piecemaker-mapping-review/index.js';
import { getConnection, getDatabasePath, initializeDatabase, projectsDb, sessionsDb, userPreferencesDb } from '@/modules/database/index.js';
import { desktopAuthRoutes } from '@/modules/desktop-auth/index.js';
import { createNotificationEvent, notifyUserIfEnabled } from '@/modules/notifications/index.js';
import { createDocxNoteCitationsLocalRouter, createDocxNoteCitationsRouter, createDocxReviewRouter } from '@/modules/piecemaker-docx/index.js';
import { createOrchestratorLocalRouter, createOrchestratorRouter, createOrchestratorService, wakeDisplay, type RunnableProvider } from '@/modules/piecemaker-orchestrateur/index.js';
import { broadcastSessionUpserted, chatRunRegistry, runDetachedChatTurn } from '@/modules/websocket/index.js';
import { createBoardRouter, createBoardService, createEtapesRouter, createEtapesService, createSuiviLocalRouter, createSuiviRouter, createSuiviService, createTachesService } from '@/modules/piecemaker-suivi/index.js';
import { providerTokenUsageService, providerModelsService, providerRuntimeService, providerSkillsService, sessionsService } from '@/modules/providers/index.js';
import { providerAuthService } from '@/modules/providers/services/provider-auth.service.js';
import { providerRegistry } from '@/modules/providers/provider.registry.js';
import { findApplicationRoot, getApplicationDataRoot, getModuleDirectory, readObjectRecord } from '@/shared/utils.js';

import { createAgentInstructionsRouter, startAgentInstructionsMigration } from './agent-instructions.js';
import { reconcileClaudeHooks, reconcileCodexHooks, reconcileVibeHooks } from './claude-hooks.js';
import { createBrain } from './brain.js';
import { createLegalOkfRouter } from './legal-okf/index.js';
import { installCustomFiles } from './custom-files.js';
import { startRequiredAnonymizer } from './anonymizer/lifecycle.js';
import { installSessionProxyRuntime } from './anonymizer/session-runtime.js';
import { installCodexPlanRuntime } from './codex-plan.js';
import { installOrchestratorRuntime, resolveOrchestratorTurnResult } from './orchestrator-runtime.js';
import { createUnifiedMcpRuntime } from './unified-mcp-runtime.js';
import { installCodexEventsRuntime } from './codex-events.js';
import { createProviderLimits, createProviderLimitsRouter } from './provider-limits.js';
import { createHermesRouter } from './hermes/routes.js';
import { installHermesPieceMaker } from './hermes/runtime.js';
import { createCitationStore } from './harness/citation-store.js';
import { installChatCitationHarness } from './harness/chat-harness.js';
import { createCitationsRouter } from './harness/citations.routes.js';
import { createPieceTitleResolver } from './harness/piece-title.js';
import { installLegalCodeHarness } from './legal-code/legal-code-harness.js';
import { openLibrary, installLibraryRuntime, installLibrarySkillVisibility } from './library/index.js';
import { applyWorkspaceSkillVisibility } from './library/skill-visibility.js';
import { createKnowledgeBackend } from './knowledge/index.js';
import { installOrchestratorMcp, unifiedMcpSession } from './orchestrator-mcp.js';
import { declarePieceMakerServer } from './mcp-declaration.js';
import { declareBundledSkills } from './skill-declaration.js';
import { installPmCommand } from './pm-command.js';
import { installDocxCommand } from './docx-command.js';
import { createTimesheetBackend } from './timesheet/index.js';
import { createCompanySearchRouter } from './company-search.js';
import { createWebSearchRouter } from './web-search.js';
import { isLoopback, parseLocalJson } from './knowledge/local-routes.js';
import { createSourceConnectors } from './source-connectors.js';
import { createCatalaCitation } from './catala-citation.js';
import { premiseDate } from './okf/index.js';
import { catalaScriptPath, createCatalaCitationCheck, createCatalaRouter, createCatalaUpdatedRouter } from './catala.js';
import { createSessionDossierRouter } from './session-dossier/session-dossier-routes.js';
import { createBodaccSearchRouter } from './bodacc-search.js';
import { createDocxDocumentRouter } from './docx-document.js';
import { createWorkflowsLocalRouter, createWorkflowsRouter } from './workflows.js';
import { createArtifactFrameRouter, createArtifactsRouter } from './artifacts.js';
import { openArtifacts } from './vendor/mcp/artifacts/artifacts.mjs';
import { readJson } from './library/provider-connectors.js';
import { createFeatureCommentsRouter } from './feature-comments.js';
import { createExternalFileRouter, createFileLinksRouter } from './file-links.js';
import { createShellEnvironmentRouter, resolveDesktopShellEnvironment } from './shell-environment.js';
import { createInstitutionalTermsRouter, openInstitutionalTerms } from './institutional-terms.js';
import { installModelDiscovery } from './model-discovery/index.js';
import { installProviderUpdates } from './provider-updates/index.js';
import { startProjectRegistry } from './project-registry.js';
import { createFolderHistory } from './folder-history/history.js';
import { createQuotaHandoffRouter } from './quota-handoff.js';
import { createOpenPanelRequestsRouter, createOpenPanelsRouter } from './open-panels.js';
import { startRemoteAccess } from './remote/index.js';
import { createTelegramRouter } from './telegram/index.js';
import { createTabularReviewLocalRouter } from './tabular-review-assistant.js';
import { createOrchestratorProviderStatuses } from './orchestrator-providers.js';
import { mistralSdkAuth } from './mistral-sdk/auth.service.js';
import { createMistralHistory, createMistralSdkAuthRouter, createMistralTabularBridge, installMistralSdk, installMistralTokenUsage, migrateMistralCustomModels, mistralCatalog } from './mistral-sdk/index.js';

await initializeDatabase();
migrateMistralCustomModels();

/**
 * Point d'entrée PieceMaker. Les modules de `server/piecemaker/vendor/` sont du
 * CommonJS : `createRequire` les charge tels quels, sans les convertir ni les
 * faire passer par `tsc`.
 *
 * Le chemin est résolu depuis la racine applicative, pas depuis `__dirname` :
 * compilé, ce fichier vit sous `dist-server/server/piecemaker/`, alors que le
 * `vendor/` (CommonJS, Python, gabarits Markdown) reste dans l'arbre source.
 */
const applicationRoot = findApplicationRoot(getModuleDirectory(import.meta.url));
const routerPath = path.join(applicationRoot, 'server', 'piecemaker', 'router.cjs');

type PieceMakerRuntimeStatus = {
  port?: number | string;
  host?: string;
  libreOffice?: boolean;
};

type PieceMakerVendorModule = {
  createPieceMakerRouter(options?: { getRuntimeStatus?: () => PieceMakerRuntimeStatus; anonymizer?: unknown; publishProjects?: () => void }): Router;
  createPieceMakerStampingLocalRouter(isLoopback: (request: express.Request) => boolean): express.Router;
  piecemakerHome(): string;
  publishProjectSource(sourceId: string, folders: string[] | null, anonymizedFolders?: string[]): void;
  stopOriginalsJobs(): Promise<void>;
};

const shellEnvironment = await resolveDesktopShellEnvironment();
const vendor = createRequire(import.meta.url)(routerPath) as PieceMakerVendorModule;

export const { piecemakerHome, stopOriginalsJobs } = vendor;
const folderHistory = createFolderHistory();
const publishProjects = startProjectRegistry((sourceId, folders, anonymizedFolders) => {
  vendor.publishProjectSource(sourceId, folders, anonymizedFolders);
  folderHistory.syncFolders(projectsDb.getProjectPaths().map((row) => row.project_path));
});
const institutionalTerms = openInstitutionalTerms(getConnection(), applicationRoot);
const { createAnonymizerService } = createRequire(import.meta.url)(path.join(applicationRoot, 'server/piecemaker/anonymizer/service.cjs'));
const anonymizer = createAnonymizerService({ homeDir: piecemakerHome() });
const ensureProxy = await startRequiredAnonymizer(anonymizer);
const citations = createCitationStore(piecemakerHome());
const sourceConnectors = createSourceConnectors();
const suivi = createSuiviService(getConnection, { ...sourceConnectors, premise: premiseDate });
const board = createBoardService(getConnection, suivi);
const pmScript = pathToFileURL(path.join(applicationRoot, 'server', 'piecemaker', 'vendor', 'skills', 'Skill-PieceMaker', 'scripts', 'pm.mjs')).href;
const herissonScript = pathToFileURL(path.join(applicationRoot, 'server', 'piecemaker', 'vendor', 'piecemaker-plugin', 'scripts', 'herisson.mjs')).href;
async function herissonReport(sessionId: string, projectPath: string, since: string) {
  const history = await sessionsService.fetchHistory(sessionId, { limit: null, offset: 0 });
  const calls = history.messages.filter(message => message.kind === 'tool_use' && message.toolName && message.timestamp >= since).map(message => ({ tool_name: message.toolName, tool_input: message.toolInput }));
  if (!calls.length) return null;
  const { workReport } = await import(herissonScript) as { workReport(root: string, calls: unknown[]): Promise<string | null> };
  return workReport(projectPath, calls);
}
async function lastSessionAnswer(sessionId: string) {
  const history = await sessionsService.fetchHistory(sessionId, { limit: null, offset: 0 });
  return history.messages.filter(message => message.kind === 'text' && message.role === 'assistant' && !message.parentToolUseId).at(-1)?.content ?? '';
}
const taches = createTachesService(piecemakerHome(), {
  open: (tache) => sessionsService.createAppSession(tache.provider as never, tache.projectPath, tache.titre).sessionId,
  run: (tache, sessionId, content) => {
    const preferences = tache.userId === null ? {} : userPreferencesDb.getPreferences(tache.userId);
    const toolsSettings = (preferences[`${tache.provider}Permissions`] ?? { allowedTools: [], disallowedTools: [], skipPermissions: false }) as { skipPermissions?: boolean };
    const turn = runDetachedChatTurn({ sessionId, userId: tache.userId, content, options: { model: tache.model, permissionMode: 'acceptEdits', toolsSettings, skipPermissions: toolsSettings.skipPermissions || false } }, { runtime: providerRuntimeService });
    return tache.type === 'redaction' ? turn.finally(() => library.refresh().catch(() => undefined)) : turn;
  },
  lastAnswer: lastSessionAnswer,
  pending: (sessionId) => providerRuntimeService.getPendingApprovalsForSession(sessionId) as Array<{ requestId: string; toolName: string; input: unknown }>,
  resolve: (requestId, decision) => providerRuntimeService.resolveToolApproval(requestId, decision),
});
function toolPreferences(provider: RunnableProvider, userId: number | null) {
  const preferences = userId === null ? {} : userPreferencesDb.getPreferences(userId);
  return readObjectRecord(preferences[`${provider}Permissions`]) ?? {};
}

function orchestratorTurnOptions(userId: number | null, { provider, permissionMode, allowedTools, disallowedTools }: { provider: RunnableProvider; permissionMode: string; allowedTools: string[]; disallowedTools: string[] }) {
  const preferences = toolPreferences(provider, userId);
  const skipPermissions = permissionMode === 'bypassPermissions' || permissionMode === 'acceptEdits' && preferences.skipPermissions === true;
  return { permissionMode, toolsSettings: { ...preferences, allowedTools, disallowedTools, permissionMode, skipPermissions }, skipPermissions };
}

const providerHistory = sessionsService.fetchHistory.bind(sessionsService);
const brain = createBrain({
  home: piecemakerHome(),
  defaultRoot: path.join(getApplicationDataRoot(), 'PieceMaker Agent'),
  skills: path.join(applicationRoot, 'server', 'piecemaker', 'vendor', 'brain', 'skills'),
});
try { brain.ensureConfigured(); } catch (error) { console.warn('[piecemaker] Brain :', error); }
const providerStatuses = createOrchestratorProviderStatuses(providerAuthService.getProviderAuthStatus, mistralSdkAuth.status);
const modelCatalog = (provider: RunnableProvider, userId: number | null, refresh?: boolean) => provider === 'mistral'
  ? mistralCatalog(userId, refresh)
  : providerModelsService.getProviderModels(provider);
const providerLimits = createProviderLimits({ connected: providerStatuses });
function tokenCount(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

async function indexedTranscript(sessionId: string, provider: 'claude' | 'codex') {
  let session = sessionsDb.getSessionById(sessionId);
  if (!session?.provider_session_id) return null;
  if (!session.jsonl_path) {
    await providerRegistry.resolveProvider(provider).sessionSynchronizer.synchronize(new Date(session.created_at));
    session = sessionsDb.getSessionById(sessionId);
  }
  return session?.provider_session_id && session.jsonl_path
    ? { nativeId: session.provider_session_id, file: session.jsonl_path, stat: await stat(session.jsonl_path) }
    : null;
}

async function* transcriptRows(handle: FileHandle, start: number, end: number, type: 'event_msg' | 'assistant') {
  if (end < start) return;
  const input = handle.createReadStream({ start, end, autoClose: false });
  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    if (!line.includes('"' + type + '"')) continue;
    try {
      const row = readObjectRecord(JSON.parse(line));
      if (row?.type === type) yield row;
    } catch { continue; }
  }
}

async function transcriptTurnUsage(sessionId: string, provider: 'claude' | 'codex', nativeBefore: string | null, before: Awaited<ReturnType<typeof indexedTranscript>>) {
  const current = await indexedTranscript(sessionId, provider);
  if (!current) return;
  if (nativeBefore && (!before || nativeBefore !== current.nativeId || before.nativeId !== current.nativeId
    || before.stat.ino !== current.stat.ino || before.stat.dev !== current.stat.dev || before.stat.size > current.stat.size)) return;
  const start = before?.stat.size ?? 0;
  if (start === current.stat.size) return;
  const handle = await open(current.file, 'r');
  try {
    const opened = await handle.stat();
    if (opened.ino !== current.stat.ino || opened.dev !== current.stat.dev || opened.size < current.stat.size) return;
    if (provider === 'codex') {
      async function* counts(from: number, to: number) {
        for await (const row of transcriptRows(handle, from, to, 'event_msg')) {
          const payload = readObjectRecord(row.payload);
          if (payload?.type !== 'token_count') continue;
          const usage = readObjectRecord(readObjectRecord(payload.info)?.total_token_usage);
          if (usage) yield { input: tokenCount(usage.input_tokens), output: tokenCount(usage.output_tokens), cacheRead: tokenCount(usage.cached_input_tokens) };
        }
      }
      let cumulativeFrom = null;
      for await (const sample of counts(0, start - 1)) cumulativeFrom = sample;
      const samples = [];
      for await (const sample of counts(start, current.stat.size - 1)) samples.push(sample);
      return { samples, cumulativeFrom };
    }

    const calls = new Map<string, { input?: number; output?: number; cacheRead?: number; cacheWrite?: number }>();
    for await (const row of transcriptRows(handle, start, current.stat.size - 1, 'assistant')) {
      const message = readObjectRecord(row.message);
      if (!message || typeof message.id !== 'string' || message.model === '<synthetic>') continue;
      const usage = readObjectRecord(message.usage);
      const cacheRead = tokenCount(usage?.cache_read_input_tokens);
      const cacheWrite = tokenCount(usage?.cache_creation_input_tokens);
      const directInput = tokenCount(usage?.input_tokens);
      const input = directInput === undefined || cacheRead === undefined || cacheWrite === undefined ? undefined : directInput + cacheRead + cacheWrite;
      calls.set(message.id, { input, output: tokenCount(usage?.output_tokens), cacheRead, cacheWrite });
    }
    return { samples: [...calls.values()] };
  } finally {
    await handle.close();
  }
}

const orchestrator = createOrchestratorService({
  centralRoot: brain.root,
  prepareCentral: brain.prepare,
  prepareDossier: brain.prepareCase,
  previousPostIds: async sessionId => {
    const { messages } = await providerHistory(sessionId);
    const calls = new Set(messages.filter(m => m.kind === 'tool_use' && (
      m.toolName === 'mcp__orchestrateur__post_message'
      || m.toolName === 'mcp__piecebridge__project.post_message'
      || (m.toolName === 'mcp__piecebridge__pm_act' && readObjectRecord(m.toolInput)?.operation === 'project.post_message')
    )).map(m => m.toolId).filter(Boolean));
    const ids = new Set<string>();
    for (const row of messages) {
      if (row.kind !== 'tool_result' || !row.toolId || !calls.has(row.toolId) || row.isError) continue;
      const result = JSON.stringify(row.toolResult?.content ?? row.content ?? '');
      for (const id of result.match(/msg_[0-9a-f-]{36}/gi) ?? []) ids.add(id);
    }
    return ids;
  },
  now: () => new Date(),
  contextRatio: async (sessionId, provider) => {
    const usage = await providerTokenUsageService.getSessionTokenUsage(sessionId, true);
    return usage.total && usage.total > 0 ? usage.used / usage.total : null;
  },
  chatChanged: sessionId => { void broadcastSessionUpserted(sessionId, true); },
  changeChatProvider: (sessionId, provider) => {
    getConnection().prepare('UPDATE sessions SET provider = ?, model = NULL WHERE session_id = ?').run(provider, sessionId);
    void broadcastSessionUpserted(sessionId);
  },
  sessionModel: sessionId => sessionsDb.getSessionById(sessionId)?.model ?? null,
  sessionExists: sessionId => Boolean(sessionsDb.getSessionById(sessionId)),
  providers: providerStatuses,
  permissions: async (provider, userId) => {
    const { allowedTools, disallowedTools } = toolPreferences(provider, userId);
    return {
      allowedTools: Array.isArray(allowedTools) ? allowedTools.filter(tool => typeof tool === 'string') : [],
      disallowedTools: Array.isArray(disallowedTools) ? disallowedTools.filter(tool => typeof tool === 'string') : [],
    };
  },
  modelCatalog,
  openSession: (provider, root, title, hidden) => sessionsService.createAppSession(provider, root, title, hidden).sessionId,
  runTurn: async (sessionId, userId, content, options) => {
    const { provider } = options;
    const nativeBefore = sessionsDb.getSessionById(sessionId)?.provider_session_id ?? null;
    const before = provider !== 'mistral' && nativeBefore ? await indexedTranscript(sessionId, provider).catch(() => null) : null;
    const result = await runDetachedChatTurn({
      sessionId, userId, content, displayContent: wakeDisplay(content) ?? undefined,
      options: {
        ...orchestratorTurnOptions(userId, options),
        attachments: options.attachments, model: options.model, effort: options.effort, piecemakerOrchestrator: true,
        ...(options.unifiedSession ? { [unifiedMcpSession]: options.unifiedSession } : {}),
      },
    }, { runtime: providerRuntimeService });
    const events = result.started ? chatRunRegistry.getRun(sessionId)?.events ?? [] : [];
    const turn = resolveOrchestratorTurnResult(result, events);
    if (!turn.started) return turn;
    const usage = provider === 'mistral'
      ? { samples: events.flatMap(event => {
        if (event.kind !== 'status' || event.text !== 'token_budget' || event.provider !== 'mistral') return [];
        const budget = readObjectRecord(event.tokenBudget);
        return budget ? [{ input: tokenCount(budget.inputTokens), output: tokenCount(budget.outputTokens) }] : [];
      }) }
      : await transcriptTurnUsage(sessionId, provider, nativeBefore, before).catch(() => undefined);
    return { ...turn, usage };
  },
  lastAnswer: lastSessionAnswer,
  herissonReport,
  history: async sessionId => {
    const history = await sessionsService.fetchHistory(sessionId, { limit: null, offset: 0 });
    return history.messages.flatMap(({ id, timestamp, kind, role, content, parentToolUseId }) =>
      kind === 'text' && role && typeof content === 'string' && !parentToolUseId ? [{ id, role, text: content, at: timestamp }] : []
    );
  },
  wasAborted: sessionId => chatRunRegistry.getRun(sessionId)?.events.some(event => event.kind === 'complete' && event.aborted === true) ?? false,
  isProcessing: sessionId => chatRunRegistry.isProcessing(sessionId),
  abort: async (provider, sessionId) => {
    const run = chatRunRegistry.getRun(sessionId);
    if (run?.status !== 'running') return false;
    const aborted = await providerRuntimeService.abort(provider, sessionId);
    if (aborted) chatRunRegistry.completeRunIfCurrent(run, { exitCode: 0, aborted });
    return aborted;
  },
  pending: sessionId => providerRuntimeService.getPendingApprovalsForSession(sessionId) as Array<{ requestId: string; toolName: string; input: unknown }>,
  resolve: (requestId, allow) => providerRuntimeService.resolveToolApproval(requestId, { allow }),
  notify: (userId, sessionId, title, text) => {
    const provider = sessionId && sessionsDb.getSessionById(sessionId)?.provider;
    const event = createNotificationEvent({ provider: provider || 'system', code: 'agent.notification', meta: { sessionName: title, message: text } });
    notifyUserIfEnabled({ userId, event: { ...event, sessionId } });
  },
  approvedFolders: () => projectsDb.getProjectPaths().map(row => row.project_path).filter(folder => path.resolve(folder) !== brain.root()),
  artifacts: root => openArtifacts(root).list({ scope: 'mine', limit: 200 }).map(({ url, title, updated_at }: { url: string; title: string; updated_at?: string }) => ({ url, title, updated_at })),
  connectors: root => Object.keys(readObjectRecord(readJson(path.join(root, '.mcp.json')).mcpServers) ?? {}),
});
orchestrator.start();
const lastSession = (projectPath: string) => {
  try { return (getConnection().prepare('SELECT session_id FROM sessions WHERE project_path=? AND (isArchived IS NULL OR isArchived = 0) ORDER BY updated_at DESC LIMIT 1').get(projectPath) as { session_id: string } | undefined)?.session_id ?? null; } catch { return null; }
};
const etapes = createEtapesService({
  home: piecemakerHome(),
  suivi,
  taches,
  etat: async (projectPath) => (await import(pmScript) as { etatDossier(project: string): Promise<{ lignes: Array<{ nom: string; texte: string; ok: boolean }>; pret: boolean }> }).etatDossier(projectPath),
  sessionOf: lastSession,
  bibliotheque: {
    skills: () => library.store.list().filter((entry) => entry.kind === 'skill'),
    activer: (projectPath, id) => {
      library.store.setEnabled(projectPath, id, true);
      applyWorkspaceSkillVisibility(library.store, projectPath);
    },
  },
});
folderHistory.onChange(etapes.invalider);
for (const { project_path: projectPath } of suivi.projects()) etapes.invalider(projectPath);
installCodexPlanRuntime(providerRuntimeService);
installCodexEventsRuntime(providerRuntimeService, sessionsService);
const hermes = installHermesPieceMaker(providerRuntimeService, applicationRoot);
const unifiedMcp = createUnifiedMcpRuntime({ authority: orchestrator });
installOrchestratorMcp(providerRegistry.resolveProvider('claude'), unifiedMcp);
installOrchestratorMcp(providerRegistry.resolveProvider('codex'), unifiedMcp);
installMistralSdk(providerRegistry.resolveProvider('mistral'), piecemakerHome(), unifiedMcp);
installMistralTokenUsage(providerTokenUsageService, sessionId => sessionsDb.getSessionById(sessionId), createMistralHistory(piecemakerHome()));
installChatCitationHarness({ runtime: providerRuntimeService, sessions: sessionsService, store: citations, ensureProxy, folderHistory, pieceTitle: createPieceTitleResolver(getConnection) });
installLegalCodeHarness({ runtime: providerRuntimeService, sessions: sessionsService, applicationRoot });
const library = await openLibrary(piecemakerHome(), applicationRoot, () => projectsDb.getProjectPaths().map((row) => row.project_path));
installLibrarySkillVisibility(providerSkillsService, library.store);
installLibraryRuntime(providerRuntimeService, sessionsService, library.store);
installOrchestratorRuntime(providerRuntimeService, sessionsService, orchestrator, id => sessionsDb.getSessionById(id)?.project_path ?? null);
installSessionProxyRuntime(providerRuntimeService, anonymizer, () => [...projectsDb.getProjectPaths(), ...projectsDb.getArchivedProjectPaths()]);
installProviderUpdates(providerRuntimeService, getApplicationDataRoot(), provider => {
  if (provider === 'mistral') mistralSdkAuth.clearCatalogs();
  if (provider === 'codex') void refreshModels(provider);
});
const refreshModels = installModelDiscovery(providerRegistry);
const timesheet = createTimesheetBackend(piecemakerHome());
const localOwner = () => {
  const users = getConnection().prepare('SELECT id FROM users WHERE is_active = 1 LIMIT 2').all() as { id: number }[];
  return users.length === 1 ? users[0].id : null;
};
const knowledge = createKnowledgeBackend(applicationRoot, {
  before: id => mappingReview.restore(id),
  completed(id, userId) {
    const user = userId ?? localOwner();
    if (user) void mappingReview.schedule(id, user, true);
  },
});
const mappingReview = createMappingReview({
  service: knowledge.getService, providers: providerStatuses, catalog: modelCatalog, proxyOrigin,
  applicationRoot, databasePath: getDatabasePath(), database: getConnection(), project: id => projectsDb.getProjectById(id)?.project_path,
  validated: async projectPath => Boolean((await etapes.lire(projectPath)).mappingValide),
  validate: projectPath => etapes.dossier({ projectPath, mappingValide: true }),
});
const remoteRouter = startRemoteAccess(applicationRoot);
installCustomFiles(applicationRoot, piecemakerHome()).catch(() => undefined);
try {
  installPmCommand({ applicationRoot, piecemakerHome: piecemakerHome() });
  installDocxCommand(piecemakerHome(), applicationRoot);
} catch (error) {
  console.warn(`[piecemaker] commande pm non installée : ${error instanceof Error ? error.message : String(error)}`);
}
try {
  const hooks = reconcileClaudeHooks(applicationRoot);
  if (!hooks.ok) console.warn(`[piecemaker] hooks Claude incomplets : ${hooks.reason ?? [...(hooks.missing ?? []), ...(hooks.deprecated ?? [])].map((entry) => entry.script).join(', ')}`);
} catch (error) {
  console.warn(`[piecemaker] hooks Claude non enregistrés : ${error instanceof Error ? error.message : String(error)}`);
}
reconcileCodexHooks(applicationRoot)
  .then((hook) => { if (!hook.ok) console.warn(`[piecemaker] hooks Codex incomplets : ${hook.reason}`); })
  .catch((error) => console.warn(`[piecemaker] hooks Codex non enregistrés : ${error instanceof Error ? error.message : String(error)}`));
reconcileVibeHooks(applicationRoot)
  .then((hook) => { if (!hook.ok) console.warn(`[piecemaker] hooks Vibe incomplets : ${hook.reason}`); })
  .catch((error) => console.warn(`[piecemaker] hooks Vibe non enregistrés : ${error instanceof Error ? error.message : String(error)}`));
startAgentInstructionsMigration(() => projectsDb.getProjectPaths().map((row) => row.project_path), path.join(piecemakerHome(), 'CLAUDE.md'), (workspace) => {
  declarePieceMakerServer(workspace);
  declareBundledSkills(workspace);
});

const catalaCitations = createCatalaCitation(sourceConnectors, citations);
const workflowsFile = path.join(piecemakerHome(), 'workflows.json');
const pmScriptPath = fileURLToPath(pmScript);
const localRouter = express.Router();
localRouter.use(parseLocalJson);
localRouter.use(desktopAuthRoutes());
localRouter.use(createMistralTabularBridge({ ensureProxy, runInProject: (id, run) => anonymizer.runInProject(id, run) }));
localRouter.use(createArtifactFrameRouter());
localRouter.use(knowledge.localRouter);
localRouter.post('/review-mapping', (request, response) => {
  if (!isLoopback(request)) return response.sendStatus(403);
  const id = typeof request.body?.folder === 'string' && projectsDb.getProjectPath(request.body.folder)?.project_id;
  const user = localOwner();
  if (!id || !user) return response.status(400).json({ error: 'Dossier inconnu ou compte local ambigu.' });
  void mappingReview.schedule(id, user);
  return response.status(202).json({ message: 'Revue demandée. Consultez le mapping dans Dossier pour le choix du fournisseur et la validation.' });
});
localRouter.use(createOrchestratorLocalRouter(orchestrator, isLoopback));
localRouter.use(createSuiviLocalRouter(suivi, isLoopback, board));
localRouter.use(createSessionDossierRouter(sessionsDb, isLoopback));
localRouter.use(createDocxNoteCitationsLocalRouter(projectsDb, isLoopback, sourceConnectors.source));
localRouter.use(createWorkflowsLocalRouter(projectsDb, isLoopback, workflowsFile, pmScriptPath));
localRouter.use(createOpenPanelRequestsRouter());
localRouter.use(createCatalaUpdatedRouter(isLoopback, () => projectsDb.getProjectPaths().map((row) => row.project_path), createCatalaCitationCheck(catalaScriptPath(applicationRoot), catalaCitations)));
localRouter.use(vendor.createPieceMakerStampingLocalRouter(isLoopback));
function proxyOrigin() {
  const status = anonymizer.status() as { enabled?: boolean; listening?: boolean; origin?: string | null };
  return status.enabled && status.listening && status.origin ? status.origin : null;
}
localRouter.use(createTabularReviewLocalRouter({ proxyOrigin }));

export function createPieceMakerLocalRouter() {
  return localRouter;
}

export function createPieceMakerRouter(options: { getRuntimeStatus?: () => PieceMakerRuntimeStatus } = {}) {
  const router = express.Router();
  router.use(express.json({ limit: '64mb' }));
  router.use(vendor.createPieceMakerRouter({ ...options, anonymizer, publishProjects }));
  router.use(createCitationsRouter(citations, (id) => {
    if (id.startsWith('catala:')) return projectsDb.getProjectPaths().some((row) => row.project_path === id.slice('catala:'.length));
    try { sessionsService.getSessionDetailsById(id); return true; } catch { return false; }
  }));
  router.use(timesheet);
  router.use('/catala', createCatalaRouter(catalaScriptPath(applicationRoot), {}, catalaCitations));
  router.use('/orchestrateur', createOrchestratorRouter(orchestrator, projectsDb, brain));
  router.use('/legal-okf', express.json({ limit: '2mb' }), createLegalOkfRouter({ home: piecemakerHome(), brainRoot: brain.root }));
  router.use('/etapes', createEtapesRouter({ ...etapes, async dossier(body) {
    const result = await etapes.dossier(body);
    if (body.mappingValide === true && typeof body.projectPath === 'string') {
      const id = projectsDb.getProjectPath(body.projectPath)?.project_id;
      if (id) mappingReview.remember(id);
    }
    return result;
  } }, taches));
  router.use('/suivi/board', createBoardRouter(board));
  router.use('/suivi', createSuiviRouter(suivi));
  router.use(createTelegramRouter());
  router.use('/hermes', createHermesRouter(hermes.ensure));
  router.use('/library', library.router);
  router.use(knowledge.router);
  router.use('/knowledge/review', mappingReview.router);
  router.use(createCompanySearchRouter());
  router.use(createWebSearchRouter());
  router.use(createBodaccSearchRouter());
  router.use(createDocxDocumentRouter());
  router.use(createDocxNoteCitationsRouter(projectsDb));
  router.use(createWorkflowsRouter(projectsDb, workflowsFile, pmScriptPath));
  router.use(createDocxReviewRouter(projectsDb));
  router.use(createFeatureCommentsRouter(projectsDb));
  router.use(createArtifactsRouter(projectsDb, {
    getSessionById: (id) => sessionsDb.getSessionById(id),
    listProjectSessions: (root) => sessionsDb.getSessionsByProjectPathIncludingArchived(root, false),
    fetchHistory: (id) => sessionsService.fetchHistory(id),
  }));
  router.use(createFileLinksRouter());
  router.use(createInstitutionalTermsRouter(institutionalTerms));
  router.use(createAgentInstructionsRouter(path.join(piecemakerHome(), 'CLAUDE.md')));
  router.use(createShellEnvironmentRouter(shellEnvironment));
  router.use(createOpenPanelsRouter(piecemakerHome()));
  router.use(createQuotaHandoffRouter({
    source: (sessionId) => {
      const session = sessionsDb.getSessionById(sessionId);
      return session?.project_path ? { provider: session.provider, projectPath: session.project_path } : null;
    },
    history: async (sessionId) => (await sessionsService.fetchHistory(sessionId, { limit: null, offset: 0 })).messages.flatMap(({ kind, role, content, parentToolUseId }) =>
      kind === 'text' && (role === 'user' || role === 'assistant') && typeof content === 'string' && !parentToolUseId ? [{ role, text: content }] : []),
    openSession: (provider, projectPath, title) => sessionsService.createAppSession(provider, projectPath, title).sessionId,
    runTurn: ({ sessionId, userId, content, displayContent, provider, model, permissionMode }) => {
      const toolsSettings = toolPreferences(provider as RunnableProvider, userId);
      return runDetachedChatTurn({ sessionId, userId, content, displayContent, options: { model, permissionMode, toolsSettings: { ...toolsSettings, permissionMode }, skipPermissions: permissionMode === 'bypassPermissions' } }, { runtime: providerRuntimeService });
    },
    announce: (sessionId) => { void broadcastSessionUpserted(sessionId); },
  }));
  router.use(remoteRouter);
  router.use(createMistralSdkAuthRouter());
  router.use(createProviderLimitsRouter(providerLimits));
  return router;
}
export type { PieceMakerRuntimeStatus };
export { createExternalFileRouter };
export { createIndexedProjectListRouter } from './project-list.js';
