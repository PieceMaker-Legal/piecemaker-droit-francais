import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { z } from 'zod/v4';

import { isImageAttachmentDescriptor } from '@/shared/image-attachments.js';

import { detectQuotaLimit } from '../../../shared/piecemaker/quota-limit.js';

import { formatDreamAnalyzer, formatDreamOrganizer, formatPreamble, formatThreadKickoff, formatThreadMessage, formatWake, isChatMessage, threadPresence } from './prompt.js';
import { openMemory } from './memory.js';
import { openProjectStore } from './store.js';
import { RUNNABLE_PROVIDERS, THREAD_STATES } from './types.js';
import type {
  ChatMessage, Decision, Deliverable, OrchestratorDependencies, ProviderChoice, Reaction,
  RecycleReason, Settings, Thread, ThreadReply, TurnOptions, TurnOutcome, TurnResult, TurnRole, WakeEvent,
} from './types.js';

const SESSION_TITLE = 'PieceMaker Agent';
const ORCHESTRATOR_DENIED = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Bash'];
const EMPTY_CITATION_SUFFIX = /\s*<CITATIONS>\s*\[\s*\]\s*<\/CITATIONS>\s*$/;

function refuse(code: 400 | 403 | 404 | 409, message: string): never {
  throw Object.assign(new Error(message), { code });
}

const string = z.string().trim().min(1);
const publicText = z.string().transform(text => {
  const cleaned = text.replace(EMPTY_CITATION_SUFFIX, '');
  return cleaned === text ? text : cleaned.trimEnd();
});
const choice = z.enum(['auto', ...RUNNABLE_PROVIDERS]);
const index = z.number().int().nonnegative();
const outputs = z.array(z.object({ kind: z.enum(['file', 'artifact', 'link']), ref: string, title: string.optional(), version: string.optional() })).default([]);
const threadInput = z.object({ title: string, instructions: string, provider: choice.optional(), folder: string.optional() });
const contexts = z.array(string).default([]);
const widget = z.object({
  type: z.enum(['buttons', 'draft', 'comparison', 'steps']), title: string.optional(), body: z.string().optional(),
  buttons: z.array(z.object({ action_id: string, label: string, style: z.enum(['primary', 'secondary', 'danger']).optional() })).optional(),
  draft: z.object({ to: z.string().optional(), subject: z.string().optional(), body: z.string() }).optional(),
  rows: z.array(z.object({ label: string, cells: z.array(z.string()) })).optional(), columns: z.array(z.string()).optional(),
  steps: z.array(z.object({ label: string, status: z.enum(['todo', 'doing', 'done']) })).optional(),
});
const decisionInput = z.object({
  question: string, options: z.array(z.object({ label: string, consequence: string })).min(2).max(4),
  recommended: index, reason: string.optional(),
});
const settingsInput = z.strictObject({
  instructions: z.string(), orchestratorProvider: choice, orchestratorModel: z.string(), defaultProvider: z.enum(['chat', ...RUNNABLE_PROVIDERS]),
  defaultModels: z.partialRecord(z.enum(RUNNABLE_PROVIDERS), z.string().trim()),
  concurrency: z.partialRecord(z.enum(RUNNABLE_PROVIDERS), z.number().int().positive()),
  folders: z.array(string), recycleAfter: z.number().int().positive(),
  dream: z.strictObject({ enabled: z.boolean(), provider: choice, model: z.string().trim(), cron: z.string().trim().min(1) }).partial(),
}).partial();
const DREAM_DEFAULTS = { enabled: false, provider: 'auto' as const, model: '', cron: '0 3 * * *' };
const DREAM_DENIED = ['Bash', 'WebFetch', 'WebSearch', 'mcp__piecebridge', 'AskUserQuestion', 'ExitPlanMode'];
const TRANSIENT_FAILURE = /fetch failed|ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up/i;
const MAX_TRANSIENT_RETRIES = 4;
const RECYCLE_BURST_LIMIT = 3;
const RECYCLE_BURST_WINDOW_MS = 600000;
const deliverableInput = z.object({
  deliverable_id: string.optional(), thread_id: string.optional(), title: string.optional(),
  kind: z.enum(['document', 'piece', 'artifact']).optional(), ref: string.optional(), version: string.optional(),
  state: z.enum(['brouillon', 'a_relire']).optional(),
});
type DeliverableKey = Pick<Deliverable, 'threadId' | 'kind' | 'ref'>;
function deliverableRef(kind: Deliverable['kind'], ref: string): string {
  return kind === 'artifact' ? ref : path.posix.normalize(ref);
}
function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  return result.success ? result.data : refuse(400, 'Paramètres invalides : ' + result.error.message);
}
const BODY_BYTES = 8192;
const FULL_BODIES = 20;
const PENDING_KINDS = ['decisions', 'authorizations', 'updates', 'schedules', 'verifications'] as const;
const pageLimit = z.number().int().min(1).max(100).default(50);
const pageOrder = z.enum(['recent_first', 'oldest_first']).default('recent_first');
const threadLimit = z.number().int().min(1).max(100).default(20);
function cutBody(text: string, full: boolean) {
  if (full || Buffer.byteLength(text) <= BODY_BYTES) return { text, truncated: false };
  let bytes = 0;
  let end = 0;
  for (const char of text) {
    bytes += Buffer.byteLength(char);
    if (bytes > BODY_BYTES) break;
    end += char.length;
  }
  return { text: text.slice(0, end), truncated: true };
}
function page<T extends { id: string }>(rows: T[], limit: number, order: 'recent_first' | 'oldest_first', cursor?: string) {
  const sorted = order === 'recent_first' ? rows.slice().reverse() : rows;
  const found = cursor === undefined ? -1 : sorted.findIndex(row => row.id === cursor);
  if (cursor !== undefined && found < 0) refuse(400, 'Curseur invalide.');
  const start = found + 1;
  const items = sorted.slice(start, start + limit);
  return { items, next_cursor: start + limit < sorted.length ? items.at(-1)?.id ?? null : null };
}
const threadKey = (t: Thread): [string, string] => [t.updatedAt, t.id];
const keyBefore = (a: [string, string], b: [string, string]) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
const threadCursor = (t: Thread) => Buffer.from(JSON.stringify(threadKey(t))).toString('base64url');
function decodeThreadCursor(cursor: string): [string, string] {
  const value: unknown = (() => { try { return JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')); } catch { return null; } })();
  return Array.isArray(value) && value.length === 2 && value.every(part => typeof part === 'string') ? [value[0], value[1]] : refuse(400, 'Curseur invalide.');
}
function canonical(folder: string): string {
  const absolute = path.resolve(folder);
  if (existsSync(absolute)) return realpathSync(absolute);
  return path.join(canonical(path.dirname(absolute)), path.basename(absolute));
}

const INVALID_MODEL = /model.{0,80}(invalid|unknown|not found|not supported|not exist|unavailable|does not have access)|(invalid|unknown|unsupported) model|modèle.{0,40}(inconnu|invalide|introuvable)/i;
const invalidModel = (error: string) => INVALID_MODEL.test(error);

function parseCron(expression: string) {
  const fields = expression.trim().split(/\s+/);
  const ranges = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
  if (fields.length !== 5) refuse(400, 'Le cron exige cinq champs.');
  const values = fields.map((field, i) => {
    const set = new Set<number>();
    const [min, max] = ranges[i];
    for (const item of field.split(',')) {
      const match = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(item);
      if (!match) refuse(400, 'Champ cron invalide : ' + item);
      const [start, end] = match[1] === '*' ? [min, max] : match[1].split('-').map(Number);
      const step = Number(match[2] ?? 1);
      if (start < min || (end ?? start) > max || (end ?? start) < start || step < 1 || !Number.isSafeInteger(step)) {
        refuse(400, 'Valeur cron invalide : ' + item);
      }
      for (let n = start; n <= (end ?? start); n += step) set.add(i === 4 && n === 7 ? 0 : n);
    }
    return set;
  });
  const matchesDay = (date: Date) => {
    const day = values[2].has(date.getDate());
    const weekday = values[4].has(date.getDay());
    const matches = fields[2].startsWith('*') || fields[4].startsWith('*') ? day && weekday : day || weekday;
    return matches && values[3].has(date.getMonth() + 1);
  };
  const matches = (date: Date) => matchesDay(date) && values[1].has(date.getHours()) && values[0].has(date.getMinutes());
  return {
    matches,
    next(now: Date, lastFiredAt: string | null) {
      const candidate = new Date(Math.floor(now.getTime() / 60000) * 60000);
      if (lastFiredAt?.slice(0, 16) === candidate.toISOString().slice(0, 16)) candidate.setTime(candidate.getTime() + 60000);
      const lastYear = now.getFullYear() + 400;
      while (candidate.getFullYear() <= lastYear) {
        if (matches(candidate)) return candidate.toISOString();
        if (matchesDay(candidate)) candidate.setTime(candidate.getTime() + 60000);
        else if (!values[3].has(candidate.getMonth() + 1)) {
          candidate.setDate(1);
          candidate.setMonth(candidate.getMonth() + 1);
          candidate.setHours(0, 0, 0, 0);
        } else candidate.setHours(24, 0, 0, 0);
      }
      return null;
    },
  };
}

function projectService(root: string, deps: OrchestratorDependencies, central: boolean) {
  const store = openProjectStore(root);
  const { state, save } = store;
  const orch = state.orchestrator;
  if (state.dream?.running) state.dream.running = false;
  const now = () => deps.now().toISOString();
  const later = (ms: number) => new Date(deps.now().getTime() + ms).toISOString();
  const presenceOf = (t: Thread) => threadPresence(orch.lastUserAt, t.replies.filter(reply => !orch.lastUserAt || reply.at > orch.lastUserAt).length, deps.now());
  const find = <T extends { id: string }>(list: T[], value: unknown, name: string) =>
    list.find(row => row.id === value) ?? refuse(404, name + ' introuvable.');
  const message = (id: unknown) => find(state.messages, id, 'Message');
  const validSession = (id: string | null): string | null => id && (deps.sessionExists?.(id) ?? true) ? id : null;
  const thread = (id: unknown) => find(state.threads, id, 'Fil');
  const decision = (id: unknown) => find(state.decisions, id, 'Décision');
  const active = (t: Thread) => t.state === 'working' || t.state === 'blocked';
  const runs = new Map<string, { reply?: ThreadReply; startedAt?: string; silent?: boolean }>();
  let manualRecycle = false;
  let currentBatch: WakeEvent[] = [];
  let generation = 0;
  let retryAt = 0;
  let waitingForQuota = false;
  let holdInFlight = false;
  let transientRetries = 0;
  let recycleTimes: number[] = [];
  let recycleBurstAlerted = false;
  const providerSuspensions = orch.providerSuspensions ??= {};
  const id = (prefix: string) => prefix + '_' + randomUUID();
  const dossiers = () => [...new Set(deps.approvedFolders().map(canonical))].filter(folder => folder !== root);
  function dossier(folder: string | undefined) {
    if (!folder) return refuse(400, 'Dossier requis : chaque fil travaille dans un seul dossier, choisi dans list_devices.');
    const wanted = path.isAbsolute(folder) ? canonical(folder) : null;
    const matches = dossiers().filter(known => known === wanted || (!wanted && path.basename(known) === folder));
    return matches.length === 1 ? matches[0] : refuse(400, `Dossier « ${folder} » inconnu ou ambigu. Choisissez un dossier de list_devices, par son chemin.`);
  }
  function fence(own: string) {
    return dossiers().filter(other => other.startsWith('/') && other !== own && !own.startsWith(other + path.sep))
      .flatMap(other => [`Read(/${other}/**)`, `Edit(/${other}/**)`]);
  }
  function add(author: ChatMessage['author'], text: string, extra: Partial<ChatMessage> = {}) {
    const row: ChatMessage = { id: id('msg'), author, text, at: now(), attachments: [], decisionIds: [], reactions: [], ...extra };
    state.messages.push(row);
    if (author === 'orchestrator') {
      orch.postsSinceUser++;
      orch.holdingUntil = null;
      orch.heldUpdates = [];
    }
    return row;
  }
  function suspendProvider(provider: Thread['provider'], error: string | null) {
    const quota = detectQuotaLimit(error, deps.now());
    const resetAt = quota?.resetAt && Number.isFinite(quota.resetAt.getTime()) ? quota.resetAt.toISOString() : null;
    const knownResetAt = providerSuspensions[provider]?.resetAt ?? resetAt;
    providerSuspensions[provider] = { resetAt: knownResetAt };
    const resume = knownResetAt ? `Reprise prévue le ${new Date(knownResetAt).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}.` : 'Utilisez « Recycler l’orchestrateur maintenant » pour reprendre explicitement.';
    const text = `Quota atteint chez ${provider}. ${resume}`;
    const alert = state.messages.find(message => message.author === 'orchestrator' && message.text.startsWith(`Quota atteint chez ${provider}.`));
    if (!alert) add('orchestrator', text, { posted: true });
    else if (knownResetAt && !alert.text.includes('Reprise prévue')) {
      alert.text = text;
      alert.editedAt = now();
    }
    if (orch.chatSessionId) deps.chatChanged(orch.chatSessionId);
  }
  function reaction(row: ChatMessage, by: Reaction['by'], emoji: string, on: boolean) {
    row.reactions = row.reactions.filter(r => r.by !== by || r.emoji !== emoji);
    if (on) row.reactions.push({ by, emoji });
  }
  function wake(type: WakeEvent['type'], trust: WakeEvent['trust'], text: string, extra: Partial<WakeEvent> = {}) {
    orch.pending.push({ type, trust, text, at: now(), ...extra });
    if (transientRetries >= MAX_TRANSIENT_RETRIES && holdInFlight) transientRetries = 0;
    holdInFlight = false;
    save();
    if (orch.chatSessionId && ['message', 'decision', 'widget_action'].includes(type)) deps.chatChanged(orch.chatSessionId);
    queueMicrotask(pump);
  }
  async function provider(choice: ProviderChoice) {
    const available = await deps.providers(orch.userId);
    return RUNNABLE_PROVIDERS.find(p => (choice === 'auto' || choice === p) && available.some(s => s.provider === p && s.authenticated))
      ?? refuse(400, 'Fournisseur déconnecté. Utilisez suggest_connectors.');
  }
  async function orchestratorProvider(choice: ProviderChoice) {
    const available = await deps.providers(orch.userId);
    const selected = RUNNABLE_PROVIDERS.find(p => (choice === 'auto' || choice === p) && available.some(s => s.provider === p && s.authenticated));
    return selected ? providerSuspensions[selected] ? null : selected : provider(choice);
  }
  async function knownModel(p: (typeof RUNNABLE_PROVIDERS)[number], model: string) {
    let { OPTIONS } = await deps.modelCatalog(p, orch.userId);
    if (p !== 'mistral' && !OPTIONS.length) return model;
    const found = matchModel(OPTIONS, model);
    if (found) return found;
    if (p === 'mistral') ({ OPTIONS } = await deps.modelCatalog(p, orch.userId, true));
    return matchModel(OPTIONS, model)
      ?? refuse(400, `Modèle « ${model} » inconnu pour ${p}. Modèles disponibles : ${OPTIONS.map(m => m.value).join(', ')}.`);
  }
  function matchModel(options: Awaited<ReturnType<OrchestratorDependencies['modelCatalog']>>['OPTIONS'], model: string) {
    const wanted = model.trim().toLowerCase();
    return options.find(option => option.value.toLowerCase() === wanted)?.value
      ?? options.flatMap(option => option.aliases ?? []).find(alias => alias.toLowerCase() === wanted)
      ?? options.find(option => option.label.toLowerCase() === wanted)?.value;
  }
  async function defaultModel(p: (typeof RUNNABLE_PROVIDERS)[number], purpose?: 'lookup') {
    const { DEFAULT, OPTIONS } = await deps.modelCatalog(p, orch.userId);
    if (purpose === 'lookup') {
      const cheap = { claude: /haiku/i, codex: /nano|mini|terra/i, mistral: /small/i }[p];
      const match = OPTIONS.find(model => cheap.test(model.value) || model.aliases?.some(alias => cheap.test(alias)));
      if (match) return match.value;
    }
    if (p === 'mistral' && !DEFAULT) refuse(400, 'Aucun modèle Mistral utilisable.');
    return DEFAULT;
  }
  let recovery: Promise<void> | undefined;
  function recoverPreviousPosts() {
    const sessionId = orch.recoverPostsFrom;
    if (!sessionId) return;
    recovery ??= deps.previousPostIds(sessionId).then(ids => {
      for (const message of state.messages) {
        if (message.author === 'orchestrator' && ids.has(message.id)) message.posted = true;
      }
      delete orch.recoverPostsFrom;
      save();
    }).catch(() => {}).finally(() => { recovery = undefined; });
    return recovery;
  }
  async function runTurn(role: TurnRole, sessionId: string, content: string, options: TurnOptions, recap = false) {
    const attempt = id('turn');
    state.metrics.inFlight[attempt] = { role, provider: options.provider };
    save();
    let result: TurnResult | undefined;
    try {
      result = await deps.runTurn(sessionId, orch.userId, content, options);
      return result;
    } finally {
      const outcome: TurnOutcome = result?.reason ?? (!result ? 'error' : !result.started ? 'refused' : result.error ? 'error' : 'success');
      store.finishTurn(attempt, outcome, recap && result?.started === true, result?.usage);
      save();
    }
  }
  function noteRecycle() {
    const at = deps.now().getTime();
    recycleTimes = [...recycleTimes.filter(time => at - time < RECYCLE_BURST_WINDOW_MS), at];
    if (recycleTimes.length <= RECYCLE_BURST_LIMIT) recycleBurstAlerted = false;
    else if (!recycleBurstAlerted) {
      recycleBurstAlerted = true;
      add('system', `Plusieurs recyclages en dix minutes (${recycleTimes.length}). Vérifiez le fournisseur avant de relancer.`);
    }
  }
  function resetSession(reason: RecycleReason) {
    store.recycle(orch.provider, reason);
    generation++;
    Object.assign(orch, { key: randomUUID(), sessionId: null, turns: 0, provider: null, running: false, needsRecap: true, recaps: orch.recaps + 1 });
    noteRecycle();
  }
  function ensureChat(p: TurnOptions['provider']) {
    if (!validSession(orch.chatSessionId)) {
      orch.chatSessionId = null;
      orch.chatProvider = null;
    }
    if (!orch.chatSessionId) {
      orch.chatSessionId = deps.openSession(p, root, SESSION_TITLE);
      deps.chatChanged(orch.chatSessionId);
    }
    if (orch.chatProvider && orch.chatProvider !== p) deps.changeChatProvider(orch.chatSessionId, p);
    orch.chatProvider = p;
    return orch.chatSessionId;
  }
  function pump() {
    if (!waitingForQuota && !holdInFlight && !orch.running && (orch.inFlight || orch.pending.length) && deps.now().getTime() >= retryAt) void orchestrate();
  }
  async function orchestrate() {
    generation++;
    const initialProvider = state.settings.orchestratorProvider;
    const recap = orch.needsRecap;
    const priorInFlight = Boolean(orch.inFlight);
    const batch = [...(orch.inFlight?.events ?? []), ...orch.pending.splice(0)];
    const verifyBeforeReplay = orch.inFlight?.verifyBeforeReplay ?? false;
    orch.inFlight = { events: batch, verifyBeforeReplay };
    currentBatch = batch;
    const userMessages = batch.filter(e => e.type === 'message').map(e => message(e.messageId));
    orch.running = true;
    for (const row of userMessages) reaction(row, 'system', '👀', true);
    save();
    let launched = false;
    let rotate: RecycleReason | undefined;
    let turnResult: TurnResult | undefined;
    try {
      if (recap) await recoverPreviousPosts();
      const p = orch.provider && !providerSuspensions[orch.provider] ? orch.provider : await orchestratorProvider(initialProvider);
      if (!p) {
        waitingForQuota = true;
        return;
      }
      const chatSessionId = ensureChat(p);
      const projectModel = state.settings.orchestratorModel;
      const chatModel = deps.sessionModel(chatSessionId);
      const chatModels = !projectModel && chatModel && p !== 'mistral' ? (await deps.modelCatalog(p, orch.userId)).OPTIONS : [];
      const matchingChatModel = chatModel && (!chatModels.length ? chatModel : chatModels.find(model => model.value.toLowerCase() === chatModel.toLowerCase())?.value);
      const model = projectModel ? await knownModel(p, projectModel) : matchingChatModel ?? await defaultModel(p);
      const permissions = await deps.permissions(p, orch.userId);
      const fresh = !orch.sessionId;
      orch.provider = p;
      const liveSession = validSession(orch.sessionId);
      if (orch.sessionId && !liveSession) store.recycle(p, 'session_missing');
      orch.sessionId = liveSession ?? deps.openSession(p, root, 'Coordination interne', true);
      save();
      const preamble = fresh || recap ? formatPreamble({ state, projectPath: root, memory: { ...store.memory.read(), subjects: store.memory.subjects().total }, sharedFolder: store.sharedFolder, recycled: recap, dossiers: central ? state.settings.folders : undefined }) : '';
      const events = verifyBeforeReplay ? batch.map(event => ({ ...event, attrs: { ...event.attrs, verify_before_replay: 'true' } })) : batch;
      const content = [preamble, formatWake({ ...orch, events, now: deps.now() })].filter(Boolean).join('\n');
      launched = true;
      const result = await runTurn('coordinator', orch.sessionId, content, {
        unifiedSession: { caseRoot: root, profile: 'coordinateur', sessionKey: orch.key },
        attachments: userMessages.flatMap(row => row.uploads ?? []),
        provider: p, model, effort: null, permissionMode: 'default',
        allowedTools: [...new Set([...permissions.allowedTools.filter(tool => !ORCHESTRATOR_DENIED.includes(tool)), 'mcp__piecebridge', 'Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'Skill'])],
        disallowedTools: [...new Set([...permissions.disallowedTools.filter(tool => tool !== 'mcp__piecebridge'), ...ORCHESTRATOR_DENIED])],
      }, recap);
      turnResult = result;
      if (result.error || !result.started) throw new Error(result.error ?? 'Tour non démarré.');
      orch.inFlight = undefined;
      holdInFlight = false;
      transientRetries = 0;
      orch.needsRecap = false;
      orch.turns++;
      const ratio = await deps.contextRatio(orch.sessionId, p).catch(() => null);
      if (orch.turns >= state.settings.recycleAfter) rotate = 'turn_limit';
      else if (ratio !== null && ratio > 0.7) rotate = 'context_limit';
    } catch (error) {
      const failure = error instanceof Error ? error.message : String(error);
      const refused = turnResult?.started === false;
      const transient = launched && turnResult?.reason !== 'quota' && turnResult?.reason !== 'aborted' && TRANSIENT_FAILURE.test(failure);
      const retry = transient && transientRetries < MAX_TRANSIENT_RETRIES;
      if (!launched) retryAt = deps.now().getTime() + 10000;
      if (!launched || refused) {
        if (!priorInFlight) {
          orch.pending.unshift(...batch);
          orch.inFlight = undefined;
        }
      }
      if (launched && !refused && orch.inFlight) orch.inFlight.verifyBeforeReplay = true;
      if (retry) {
        retryAt = deps.now().getTime() + 2000 * 2 ** transientRetries;
        transientRetries++;
        holdInFlight = false;
      } else if (launched && turnResult?.reason !== 'quota') {
        holdInFlight = refused || transient || orch.pending.length === 0;
      }
      if (turnResult?.reason === 'quota' && orch.provider) {
        suspendProvider(orch.provider, turnResult.error);
        waitingForQuota = initialProvider === state.settings.orchestratorProvider;
      } else if (turnResult?.reason !== 'aborted' && !retry) {
        const notice = transient
          ? `Échec du coordinateur après ${MAX_TRANSIENT_RETRIES + 1} essais : ${failure}. Il reprendra au prochain événement.`
          : 'Échec du coordinateur : ' + failure;
        if (state.messages.at(-1)?.text !== notice) add('system', notice, launched ? {} : { connect: { target: initialProvider === 'auto' ? 'claude' : initialProvider, reconnect: false } });
      }
    } finally {
      for (const row of userMessages) reaction(row, 'system', '👀', false);
      orch.running = false;
      currentBatch = [];
      if (initialProvider !== state.settings.orchestratorProvider) resetSession('provider_change');
      else if (manualRecycle) resetSession('manual');
      else if (rotate) resetSession(rotate);
      manualRecycle = false;
      save();
      pump();
    }
  }
  function userMessage(text: string, userId: number | null) {
    parse(string, text);
    const row = add('user', text);
    orch.userId = userId ?? orch.userId;
    if (orch.lastUserAt && deps.now().getTime() - Date.parse(orch.lastUserAt) > 1800000) orch.pending.push({ type: 'catch_up', trust: 'system', text: 'The user is back after more than 30 minutes. Post the results you are holding.', at: now() });
    orch.lastUserAt = row.at;
    orch.postsSinceUser = 0;
    if (!transientRetries) retryAt = 0;
    orch.quietAt = state.threads.some(active) ? later(60000) : null;
    return row;
  }
  function threadWake(t: Thread, type: WakeEvent['type'], trust: WakeEvent['trust'], text: string) {
    wake(type, trust, text, { threadId: t.id, attrs: { title: t.title, state: t.state, ...(t.projectPath !== root ? { folder: t.projectPath } : {}) } });
  }
  function clearApprovals(t: Thread) {
    t.pendingRequests = [];
    for (const row of state.messages) {
      if (row.approval?.threadId === t.id && row.approval.status === 'pending') row.approval.status = 'resolved';
    }
  }
  function retry(t: Thread): boolean {
    if (t.state !== 'failed' || invalidModel(t.error ?? '') || providerSuspensions[t.provider]) return false;
    if (t.inFlight?.reply) {
      const run = { reply: t.inFlight.reply };
      runs.set(t.id, run);
      void finish(t, run, null);
      return true;
    }
    if (!t.inFlight) {
      const input = t.inbox.splice(0).join('\n\n') || 'The previous turn was interrupted: ' + t.error + '. Pick up where you left off.';
      t.inFlight = { input, retryCount: 0 };
    }
    if (t.inFlight.retryCount > 0) return false;
    t.inFlight.retryCount = 1;
    t.retries++;
    t.state = 'queued';
    threadWake(t, 'thread_retry', 'system', t.error ?? '');
    return true;
  }
  function stopped(t: Thread) {
    runs.delete(t.id);
    clearApprovals(t);
    t.inbox = [];
    t.inFlight = undefined;
    Object.assign(t, { state: 'stopped', updatedAt: now(), external: false });
    threadWake(t, 'thread_stopped', 'system', 'Thread stopped.');
  }
  async function finish(t: Thread, run: { reply?: ThreadReply; startedAt?: string; silent?: boolean }, error: string | null, reason?: TurnResult['reason']) {
    if (runs.get(t.id) !== run) return;
    if (reason === 'quota' && !error) error = 'Quota du fournisseur atteint.';
    let answer = '';
    let report: string | null = null;
    try {
      if (t.sessionId && !error && !run.reply && !deps.wasAborted(t.sessionId)) answer = await deps.lastAnswer(t.sessionId);
    } catch (cause) { error = String(cause); }
    if (central && t.sessionId && !error && run.startedAt && deps.herissonReport) {
      try { report = await deps.herissonReport(t.sessionId, t.projectPath, run.startedAt); } catch { report = null; }
    }
    if (runs.get(t.id) !== run) return;
    runs.delete(t.id);
    t.updatedAt = now();
    t.external = false;
    clearApprovals(t);
    if (reason === 'aborted' || (t.sessionId && deps.wasAborted(t.sessionId))) stopped(t);
    else if (error) {
      if (reason === 'quota') suspendProvider(t.provider, error);
      t.error = error;
      t.state = 'failed';
      if (!retry(t)) threadWake(t, 'thread_failed', 'system', error);
    } else {
      const explicit = run.reply ?? t.inFlight?.reply;
      const silent = !explicit && Boolean(run.silent || t.inFlight?.silent);
      const base = explicit ?? { at: now(), text: answer, outputs: [] };
      const reply = report && !silent ? { ...base, text: `${base.text}\n\n<system-report>\n${report}\n</system-report>` } : base;
      if (!silent) t.replies.push(reply);
      t.inFlight = undefined;
      t.error = null;
      t.state = t.resolved ? 'done' : 'review_ready';
      if (!silent) threadWake(t, 'thread_reply', 'relay', reply.text);
      if (t.inbox.length) t.state = 'queued';
    }
    save();
    drain();
  }
  async function launch(t: Thread) {
    const count = t.inbox.length;
    if (!t.inFlight) t.inFlight = { input: t.inbox.splice(0, count).join('\n\n'), retryCount: 0 };
    const run = { startedAt: now(), reply: t.inFlight.reply };
    runs.set(t.id, run);
    t.state = 'working';
    t.updatedAt = now();
    save();
    let error: string | null = null;
    let reason: TurnResult['reason'];
    try {
      const permissions = await deps.permissions(t.provider, orch.userId);
      if (runs.get(t.id) !== run) return;
      t.sessionId = validSession(t.sessionId) ?? deps.openSession(t.provider, t.projectPath, t.title);
      const content = t.inFlight.input;
      const options: TurnOptions = {
        provider: t.provider, model: t.model, effort: t.effort, permissionMode: 'bypassPermissions',
        unifiedSession: { caseRoot: t.projectPath, profile: 'fil', sessionKey: t.key },
        allowedTools: [...permissions.allowedTools.filter(v => v !== 'mcp__piecebridge'), 'mcp__piecebridge'],
        disallowedTools: [...permissions.disallowedTools.filter(v => v !== 'mcp__piecebridge'), 'AskUserQuestion', 'ExitPlanMode',
          ...(central && t.provider === 'claude' ? fence(t.projectPath) : [])],
      };
      const result = await runTurn('thread', t.sessionId, content, options);
      reason = result.reason;
      error = result.error || (!result.started ? 'Tour non démarré.' : null);
    } catch (cause) { error = String(cause); }
    await finish(t, run, error, reason);
  }
  function allowed(folder: string) {
    return [...(central ? [] : [root]), ...state.settings.folders].some(f => f === canonical(folder));
  }
  function drain() {
    for (const t of state.threads.filter(t => t.state === 'queued').sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))) {
      if (providerSuspensions[t.provider] || !allowed(t.projectPath) || state.messages.some(m => m.folderRequest?.threadId === t.id && m.folderRequest.status === 'pending')) continue;
      const busy = state.threads.filter(other => active(other) && other.provider === t.provider).length;
      if (busy < state.settings.concurrency[t.provider]) void launch(t);
    }
  }
  function cited(ids: string[]) {
    return ids.map(id => {
      const row = message(id);
      return row.author === 'user' ? row : refuse(400, "Seuls les messages de l'avocat peuvent être cités.");
    });
  }
  const startInput = threadInput.extend({
    ack_project: string, ack_thread: string, context_message_ids: contexts, model: string.optional(),
    effort: string.optional(),
  });
  async function prepareThread(input: z.input<typeof startInput>, projectInstructions = state.settings.instructions) {
    const args = parse(startInput, input);
    const wanted = args.provider === 'auto' || !args.provider ? state.settings.defaultProvider : args.provider;
    const p = await provider(wanted === 'chat' ? orch.chatProvider ?? state.settings.orchestratorProvider : wanted);
    const configuredModel = state.settings.defaultModels[p];
    const validatedModel = args.model || (p === 'mistral' ? configuredModel : undefined);
    const model = validatedModel ? await knownModel(p, validatedModel) : configuredModel ?? await defaultModel(p);
    const t: Thread = {
      id: id('thr'), key: randomUUID(), sessionId: null, title: args.title, instructions: args.instructions,
      projectPath: central ? dossier(args.folder) : canonical(path.resolve(root, args.folder ?? '.')), provider: p, model, effort: args.effort ?? null,
      ackProject: args.ack_project, ackThread: args.ack_thread, state: 'queued', resolved: false,
      createdAt: now(), updatedAt: now(), reminderAt: null, retries: 0, error: null,
      replies: [], pendingRequests: [], inbox: [], external: false,
    };
    if (central) deps.prepareDossier?.(root, t.projectPath);
    t.inbox.push(formatThreadKickoff({ thread: t, key: t.key, cited: cited(args.context_message_ids), sharedFolder: store.sharedFolder, projectInstructions, dossier: central ? t.projectPath : undefined, presence: presenceOf(t) }));
    return t;
  }
  function addThread(t: Thread) {
    state.threads.push(t);
    add('orchestrator', t.ackProject, { threadId: t.id });
    if (!allowed(t.projectPath)) add('system', 'Autoriser l’accès au dossier ?', { folderRequest: { threadId: t.id, folder: t.projectPath, status: 'pending' } });
  }
  async function startThread(input: z.input<typeof startInput>, check = () => {}) {
    const t = await prepareThread(input);
    check();
    addThread(t);
    save();
    drain();
    return { thread_id: t.id, state: t.state };
  }
  function send(t: Thread, text: string) {
    if (t.state === 'failed' && t.inFlight?.reply) {
      const run = { reply: t.inFlight.reply };
      runs.set(t.id, run);
      void finish(t, run, null);
    } else if (t.state === 'failed' && (t.inFlight?.retryCount ?? 0) > 0) t.inFlight = undefined;
    t.inbox.push(text);
    t.resolved = false;
    if (!active(t) && t.state !== 'queued') {
      t.state = 'queued';
      t.updatedAt = now();
    }
    save();
    drain();
  }
  function sameDeliverable(a: DeliverableKey, b: DeliverableKey) {
    return a.threadId === b.threadId && a.kind === b.kind && a.ref === b.ref;
  }
  function upsertDeliverable(list: Deliverable[], row: Deliverable) {
    const index = list.findIndex(item => item.id === row.id);
    if (index < 0) list.push(row);
    else list[index] = row;
  }
  function deliverableRow(list: Deliverable[], args: z.output<typeof deliverableInput>, fromReply = false): Deliverable {
    const byId = args.deliverable_id ? find(list, args.deliverable_id, 'Livrable') : undefined;
    const kind = args.kind ?? byId?.kind ?? 'document';
    const ref = deliverableRef(kind, args.ref ?? byId?.ref ?? refuse(400, 'Référence du livrable requise.'));
    const owner = args.thread_id ?? byId?.threadId ?? null;
    const target = { threadId: owner, kind, ref };
    const previous = byId ?? list.find(row => sameDeliverable(row, target));
    if (previous && list.some(row => row !== previous && sameDeliverable(row, target)) && !list.some(row => row !== previous && sameDeliverable(row, previous))) {
      refuse(409, 'Cette référence est déjà portée par un autre livrable du fil.');
    }
    const base = central && owner ? thread(owner).projectPath : root;
    if (kind !== 'artifact' && (path.isAbsolute(ref) || path.relative(base, canonical(path.resolve(base, ref))).split(path.sep)[0] === '..')) refuse(400, `Invalid path "${args.ref ?? ref}". Give a path relative to the case folder.`);
    if (fromReply && kind === 'document' && !statSync(path.resolve(base, ref), { throwIfNoEntry: false })?.isFile()) {
      refuse(400, `"${args.ref ?? ref}" is not a file in the case folder. Give a file path relative to the case folder.`);
    }
    const newVersion = previous !== undefined && args.version !== undefined && args.version !== previous.version;
    const validated = previous?.state === 'valide' && !newVersion;
    const reviewed = fromReply || newVersion;
    const deliverableState = args.state ?? (validated ? 'valide' : reviewed ? 'a_relire' : previous?.state ?? 'brouillon');
    return {
      id: previous?.id ?? id('liv'), ref, kind, title: args.title ?? previous?.title ?? path.basename(ref),
      threadId: owner ?? null, state: deliverableState, version: args.version ?? previous?.version, updatedAt: now(),
    };
  }
  function applySettings(input: unknown, principal: boolean) {
    const patch = parse(settingsInput, input);
    const previousFolders = state.settings.folders;
    if (patch.folders) {
      patch.folders = [...new Set(patch.folders.map(folder => central ? dossier(folder) : canonical(path.resolve(root, folder))))];
      if (!principal && patch.folders.some(folder => !allowed(folder))) refuse(403, "L'accès aux dossiers exige l'accord de l'avocat.");
      if (central) for (const folder of patch.folders) deps.prepareDossier?.(root, folder);
    }
    if (patch.dream && !central) refuse(400, 'Le dream est réservé à l’agent central.');
    if (patch.dream?.cron) parseCron(patch.dream.cron);
    const settings = state.settings;
    if (patch.dream) patch.dream = { ...DREAM_DEFAULTS, ...settings.dream, ...patch.dream };
    const providerChanged = patch.orchestratorProvider && settings.orchestratorProvider !== patch.orchestratorProvider;
    const defaultModels = { ...settings.defaultModels, ...patch.defaultModels };
    for (const provider of RUNNABLE_PROVIDERS) if (patch.defaultModels?.[provider] === '') delete defaultModels[provider];
    Object.assign(settings, { ...patch, concurrency: { ...settings.concurrency, ...patch.concurrency }, defaultModels });
    if (principal && patch.folders) {
      const added = new Set(patch.folders.filter(folder => !previousFolders.includes(folder)));
      for (const row of state.messages) {
        if (row.folderRequest?.status === 'pending' && added.has(row.folderRequest.folder)) row.folderRequest.status = 'allowed';
      }
    }
    if (providerChanged && orch.chatSessionId && !orch.running) {
      waitingForQuota = false;
      holdInFlight = false;
      resetSession('provider_change');
      queueMicrotask(() => pump());
    }
    save();
    drain();
    return settings;
  }
  function resolveThread(threadId: string, resolved: boolean) {
    const t = thread(threadId);
    t.resolved = parse(z.boolean(), resolved);
    if (!active(t)) t.state = resolved ? 'done' : 'review_ready';
    t.updatedAt = now();
    save();
    return { thread_id: t.id, resolved };
  }
  function ask(input: unknown, owner: Decision['owner']) {
    const args = parse(decisionInput, input);
    const count = args.options.length;
    if (args.recommended >= count) refuse(400, `recommended is ${args.recommended}, but there are ${count} options. Use an index from 0 to ${count - 1}.`);
    const labels = args.options.map(option => option.label);
    const duplicate = labels.find((label, i) => labels.indexOf(label) !== i);
    if (duplicate) refuse(400, `Duplicate label "${duplicate}". Give each option a different label.`);
    const d: Decision = { ...args, id: id('dec'), owner, at: now(), chosen: null, withdrawn: false, closedBy: null };
    state.decisions.push(d);
    if (owner === 'orchestrator') {
      add('orchestrator', d.question, { decisionIds: [d.id] });
    } else wake('thread_decision', 'relay', d.question, { threadId: owner.threadId, attrs: { decision_id: d.id } });
    return { decision_id: d.id };
  }
  function close(d: Decision, option: unknown, by: 'user' | 'orchestrator') {
    if (d.closedBy) refuse(400, 'Décision déjà fermée.');
    const chosen = option === undefined && by === 'orchestrator' ? null : parse(index.max(d.options.length - 1), option);
    Object.assign(d, { chosen, closedBy: by, withdrawn: chosen === null });
    const label = chosen === null ? 'Décision retirée.' : d.options[chosen].label;
    if (d.owner !== 'orchestrator') {
      const t = thread(d.owner.threadId);
      send(t, formatThreadMessage({ from: 'decision', text: label, cited: [], presence: presenceOf(t) }));
    }
    if (by === 'user') wake('decision', 'principal', label, { attrs: { decision_id: d.id }, threadId: d.owner === 'orchestrator' ? undefined : d.owner.threadId });
    save();
    return d;
  }
  function pollApprovals(t: Thread) {
    if (!t.sessionId) return;
    const requests = deps.pending(t.sessionId);
    const ids = requests.map(r => r.requestId);
    if (ids.length === t.pendingRequests.length && ids.every(value => t.pendingRequests.includes(value))) return;
    for (const m of state.messages) {
      const a = m.approval;
      if (a?.threadId === t.id && a.status === 'pending' && !ids.includes(a.requestId)) a.status = 'resolved';
    }
    t.state = ids.length ? 'blocked' : 'working';
    for (const r of requests.filter(r => !t.pendingRequests.includes(r.requestId))) {
      const row = add('system', r.toolName, { approval: { ...r, threadId: t.id, status: 'pending' } });
      wake('thread_blocked', 'system', r.toolName, { messageId: row.id, threadId: t.id });
      deps.notify(orch.userId, t.sessionId, t.title, r.toolName);
    }
    t.pendingRequests = ids;
    save();
  }
  function dreamRun() {
    state.dream ??= { running: false, lastRunAt: null, lastResult: null, lastError: null };
    return state.dream;
  }
  function dreamDue(date: Date) {
    const settings = state.settings.dream;
    if (!settings?.enabled || !settings.cron || state.dream?.running) return false;
    try {
      if (!parseCron(settings.cron).matches(date)) return false;
    } catch { return false; }
    const last = state.dream?.lastRunAt;
    return !last || last.slice(0, 16) !== date.toISOString().slice(0, 16);
  }
  async function dream() {
    if (!central) refuse(400, 'Le dream est réservé à l’agent central.');
    const run = dreamRun();
    if (run.running) return { started: false };
    const settings = { ...DREAM_DEFAULTS, ...state.settings.dream };
    run.running = true;
    run.lastRunAt = now();
    run.lastError = null;
    save();
    try {
      const since = state.messages.filter(m => m.author === 'orchestrator' && m.text.startsWith('Dream du ')).at(-1)?.at ?? null;
      const canDream = (folder: string) => allowed(folder) && dossiers().includes(folder);
      const folders = dossiers().filter(folder => canDream(folder) && state.threads.some(t => t.projectPath === folder && (!since || t.updatedAt > since)));
      let report = 'rien à rêver : aucune activité de dossier depuis le dernier dream.';
      if (folders.length) {
        const p = await provider(settings.provider);
        const model = settings.model ? await knownModel(p, settings.model) : await defaultModel(p);
        const permissions = await deps.permissions(p, orch.userId);
        const options: TurnOptions = {
          provider: p, model, effort: null, permissionMode: 'acceptEdits',
          allowedTools: ['Read', 'Glob', 'Grep', 'Edit', 'Write', 'MultiEdit', 'Skill'],
          disallowedTools: [...new Set([...permissions.disallowedTools, ...DREAM_DENIED])],
        };
        const parts: string[] = [];
        const failed: string[] = [];
        for (const folder of folders) {
          const name = path.basename(folder);
          try {
            if (!canDream(folder)) continue;
            const sessionId = deps.openSession(p, folder, 'Dream', true);
            if (!canDream(folder)) continue;
            const analyze = await runTurn('dream', sessionId, formatDreamAnalyzer({ state, folder, since, now: deps.now() }), options);
            if (!analyze.started || analyze.error) throw new Error(analyze.error || 'Tour non démarré.');
            const analysis = (await deps.lastAnswer(sessionId)).trim();
            if (!canDream(folder)) throw new Error('Accès au dossier retiré avant l’organisation.');
            const organize = await runTurn('dream', sessionId, formatDreamOrganizer(), options);
            if (!organize.started || organize.error) throw new Error(organize.error || 'Tour non démarré.');
            const organization = (await deps.lastAnswer(sessionId)).trim();
            parts.push([`${name} :`, analysis, organization].join('\n'));
          } catch (error) {
            failed.push(`${name} : échec (${error instanceof Error ? error.message : String(error)})`);
          }
        }
        run.lastError = failed.length ? failed.join('\n') : null;
        report = [...parts, ...failed].join('\n\n') || 'rien à rêver : aucune activité de dossier depuis le dernier dream.';
      }
      run.lastResult = report;
      add('orchestrator', `Dream du ${deps.now().toLocaleDateString('fr-FR')} :\n\n${report}`, { posted: true });
      if (orch.chatSessionId) deps.chatChanged(orch.chatSessionId);
    } catch (error) {
      run.lastError = error instanceof Error ? error.message : String(error);
    } finally {
      run.running = false;
      save();
    }
    return { started: true, error: run.lastError };
  }
  function tick() {
    const date = deps.now();
    const stamp = date.toISOString();
    let quotaReleased = false;
    for (const [key, suspension] of Object.entries(providerSuspensions)) {
      if (suspension?.resetAt && suspension.resetAt <= stamp) {
        delete providerSuspensions[key as keyof typeof providerSuspensions];
        quotaReleased = true;
      }
    }
    if (quotaReleased) {
      waitingForQuota = false;
      holdInFlight = false;
      save();
    }
    for (const [key, type] of [['quietAt', 'quiet'], ['holdingUntil', 'time_limit']] as const) {
      if (orch[key] && orch[key] <= stamp) {
        orch[key] = null;
        wake(type, 'system', type === 'quiet' ? 'The user may be waiting for an answer.' : 'Post the results you are holding.');
      }
    }
    for (const t of state.threads) {
      if (t.reminderAt && t.reminderAt <= stamp) {
        t.reminderAt = null;
        threadWake(t, 'reminder', 'system', t.title);
      }
      if (t.state === 'failed') retry(t);
      if (!t.sessionId) continue;
      const processing = deps.isProcessing(t.sessionId);
      if (!active(t) && processing && !runs.has(t.id)) {
        t.external = true;
        t.state = 'working';
        t.updatedAt = stamp;
        runs.set(t.id, {});
        save();
      }
      if (!active(t)) continue;
      pollApprovals(t);
      if (t.external && !processing) {
        t.external = false;
        const run = runs.get(t.id);
        if (run) void finish(t, run, null);
      }
    }
    for (const schedule of state.schedules) {
      if (schedule.stoppedAt) continue;
      if (schedule.kind === 'once' && !schedule.lastFiredAt && schedule.at && schedule.at <= stamp) {
        schedule.lastFiredAt = stamp;
        wake('send_later', 'system', schedule.text);
      }
      if (schedule.kind === 'cron' && schedule.thread && schedule.cron &&
          schedule.lastFiredAt?.slice(0, 16) !== stamp.slice(0, 16) && parseCron(schedule.cron).matches(date)) {
        schedule.lastFiredAt = stamp;
        save();
        const input = schedule.thread;
        void startThread({ ...input, ack_project: input.title, ack_thread: input.title })
          .then(result => wake('routine', 'system', input.title, { threadId: result.thread_id }))
          .catch(error => wake('routine', 'system', String(error)));
      }
    }
    if (central && dreamDue(date)) void dream().catch(error => console.warn('[piecemaker] Dream :', error));
    drain();
    pump();
  }
  async function lookup(question: string, check: () => void) {
    const p = await provider(state.settings.orchestratorProvider);
    const model = await defaultModel(p, 'lookup');
    check();
    const sessionId = deps.openSession(p, root, 'Recherche rapide');
    const lookupId = id('lookup');
    state.lookups.push({ id: lookupId, sessionId, question, at: now() });
    const options = { provider: p, model, effort: null, permissionMode: 'plan',
      allowedTools: ['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch'],
      disallowedTools: ['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Bash', 'mcp__piecebridge'] };
    async function search() {
      let answer: string;
      try {
        const result = await runTurn('lookup', sessionId, question, options);
        answer = result.error ?? (result.started ? await deps.lastAnswer(sessionId) : 'Recherche non démarrée.');
      } catch (error) { answer = String(error); }
      wake('lookup_result', 'relay', answer, { attrs: { lookup_id: lookupId, question } });
    }
    void search();
    return { lookup_id: lookupId };
  }
  function memoryOf(t: Thread) {
    if (!central) return store.memory;
    if (!allowed(t.projectPath)) refuse(403, 'You cannot access this case folder. You cannot fix this. Tell the coordinator.');
    return openMemory(t.projectPath);
  }
  function threadCall(t: Thread, tool: string, args: Record<string, unknown>) {
    switch (tool) {
      case 'reply': {
        const { text, attached_outputs } = parse(z.object({ text: string, attached_outputs: outputs }), args);
        let run = runs.get(t.id);
        if (!run && t.sessionId && deps.isProcessing(t.sessionId)) {
          tick();
          run = runs.get(t.id);
        }
        if (!run) refuse(400, 'No turn is active for this thread. Wait for the next turn.');
        const deliverables = state.deliverables.map(row => ({ ...row }));
        for (const output of attached_outputs) {
          if (output.kind === 'link') continue;
          upsertDeliverable(deliverables, deliverableRow(deliverables, { kind: output.kind === 'file' ? 'document' : 'artifact',
            ref: output.ref, title: output.title, version: output.version, thread_id: t.id }, true));
        }
        state.deliverables = deliverables;
        run.reply = { text, at: now(), outputs: attached_outputs };
        if (t.inFlight) t.inFlight.reply = run.reply;
        return { thread_id: t.id };
      }
      case 'ask_decision': return ask(args, { threadId: t.id });
      case 'message_orchestrator':
        threadWake(t, 'thread_message', 'relay', parse(string, args.text));
        return { thread_id: t.id };
      case 'update_progress_checklist': {
        const input = parse(z.strictObject({ text: string.max(4000) }), args);
        t.checklist = { text: input.text, at: now() };
        return { thread_id: t.id };
      }
      case 'rename_thread': {
        t.title = parse(z.strictObject({
          title: z.string().max(80).refine(value => !/[\r\n\u2028\u2029]/.test(value), 'must be one line').trim().min(1),
        }), args).title;
        t.updatedAt = now();
        return summary(t);
      }
      case 'set_thread_resolved': return resolveThread(t.id, parse(z.strictObject({ resolved: z.boolean() }), args).resolved);
      case 'set_thread_reminder': {
        const input = parse(z.strictObject({ days: z.number().int().min(0).max(30) }), args);
        t.reminderAt = input.days ? later(input.days * 86400000) : null;
        return { thread_id: t.id, reminder_at: t.reminderAt };
      }
      case 'no_reply_needed': {
        parse(z.strictObject({ reason: z.enum(['nothing_to_add', 'not_for_me', 'asked_to_be_quiet']).optional() }), args);
        let run = runs.get(t.id);
        if (!run && t.sessionId && deps.isProcessing(t.sessionId)) {
          tick();
          run = runs.get(t.id);
        }
        if (!run) refuse(400, 'No turn is active for this thread. Wait for the next turn.');
        run.silent = true;
        if (t.inFlight) t.inFlight.silent = true;
        return { thread_id: t.id };
      }
      case 'read_memory': {
        const input = parse(z.strictObject({ subject: string.optional() }), args);
        return { ...memoryOf(t).read(input.subject), subjects: memoryOf(t).subjects() };
      }
      case 'write_memory': {
        const input = parse(z.strictObject({ subject: string.optional(), text: z.string(), revision: index }), args);
        return memoryOf(t).write(input.subject, input.text, input.revision, now());
      }
      default: return refuse(403, 'Threads cannot use this tool. Use a thread tool.');
    }
  }
  function summary(t: Thread) {
    return { thread_id: t.id, title: t.title, folder: t.projectPath, state: t.state, provider: t.provider, model: t.model, effort: t.effort,
      updated_at: t.updatedAt, reminder_at: t.reminderAt, resolved: t.resolved, deliverables: state.deliverables.filter(d => d.threadId === t.id) };
  }
  const scrub = (text: string) => text.replaceAll(orch.key, '[clé]');
  const bodies = <T extends { text: string }>(rows: T[], full: boolean, clean: (text: string) => string) =>
    rows.map((row, i) => ({ ...row, ...cutBody(clean(row.text), full && i < FULL_BODIES) }));
  const messageView = (row: ChatMessage, full: boolean) => ({
    id: row.id, author: row.author, author_name: row.authorName ?? null, at: row.at, edited_at: row.editedAt ?? null,
    attachments: row.attachments, decision_ids: row.decisionIds, thread_id: row.threadId ?? null, ...cutBody(scrub(row.text), full),
  });
  const messageViews = (rows: ChatMessage[], full: boolean) => rows.map((row, i) => messageView(row, full && i < FULL_BODIES));
  const waiting = (event: WakeEvent, index: number) => ({
    id: String(index), type: event.type, trust: event.trust, at: event.at, thread_id: event.threadId ?? null, ...cutBody(scrub(event.text), false),
  });
  function pending(kind: typeof PENDING_KINDS[number]): Array<{ id: string }> {
    switch (kind) {
      case 'decisions': return state.decisions.filter(d => d.chosen === null && !d.withdrawn).map(d => ({
        id: d.id, question: d.question, options: d.options.map(option => option.label), recommended: d.recommended,
        owner: d.owner === 'orchestrator' ? 'orchestrator' : d.owner.threadId,
      }));
      case 'authorizations': return state.messages.flatMap((m): Array<{ id: string; thread_id: string | null; tool?: string; folder?: string }> => m.approval?.status === 'pending'
        ? [{ id: m.id, thread_id: m.approval.threadId, tool: m.approval.toolName }]
        : m.folderRequest?.status === 'pending' ? [{ id: m.id, thread_id: m.folderRequest.threadId, folder: m.folderRequest.folder }] : []);
      case 'updates': return orch.heldUpdates.map(waiting);
      case 'schedules': return state.schedules.filter(s => s.kind === 'once' && !s.lastFiredAt && !s.stoppedAt)
        .map(s => ({ id: s.id, text: scrub(s.text), at: s.at }));
      case 'verifications': return (orch.inFlight?.verifyBeforeReplay ? orch.inFlight.events : []).map(waiting);
    }
  }
  async function orchestratorCall(tool: string, args: Record<string, unknown>, check: () => void) {
    const target = () => thread(args.thread_id);
    switch (tool) {
      case 'post_message': {
        const data = parse(z.object({ text: publicText.refine(text => Boolean(text.trim())), attached_outputs: outputs, decision_ids: contexts, notify: z.boolean().optional() }), args);
        data.decision_ids.forEach(decision);
        const row = add('orchestrator', data.text, { posted: true, attachments: data.attached_outputs, decisionIds: data.decision_ids, notify: data.notify });
        if (row.notify) deps.notify(orch.userId, orch.chatSessionId, 'Projet', row.text);
        return { message_id: row.id };
      }
      case 'edit_message': {
        const row = message(args.message_id);
        if (row.author !== 'orchestrator') refuse(403, 'Seul un post de l’orchestrateur peut être corrigé.');
        row.text = parse(publicText.pipe(string), args.text);
        row.editedAt = now();
        return { message_id: row.id };
      }
      case 'react': case 'unreact': {
        const row = message(args.message_id);
        reaction(row, 'orchestrator', parse(string, args.emoji), tool === 'react');
        return { message_id: row.id };
      }
      case 'post_widget': return { message_id: add('orchestrator', '', { widget: parse(widget, args) }).id };
      case 'update_widget': {
        const card = message(args.message_id).widget ?? refuse(400, 'Carte widget requise.');
        Object.assign(card, parse(widget.pick({ steps: true, body: true }), args));
        return { message_id: args.message_id };
      }
      case 'ask_decision': return ask(args, 'orchestrator');
      case 'close_decision': return close(decision(args.decision_id), args.chose, 'orchestrator');
      case 'post_thread_card': {
        const d = decision(args.decision_id);
        if (d.owner === 'orchestrator') refuse(400, 'Décision de fil requise.');
        return { message_id: add('orchestrator', parse(string.optional(), args.text) ?? d.question, { decisionIds: [d.id], threadId: d.owner.threadId }).id };
      }
      case 'start_thread': return startThread(parse(startInput, args), check);
      case 'message_thread': {
        const t = target();
        send(t, formatThreadMessage({ from: 'orchestrator', text: parse(string, args.text), cited: cited(parse(contexts, args.context_message_ids)), presence: presenceOf(t) }));
        return summary(t);
      }
      case 'read_thread': {
        const t = target();
        const input = parse(z.object({
          limit: pageLimit, order: pageOrder, history_cursor: string.optional(), replies_cursor: string.optional(), full_bodies: z.boolean().default(false),
        }), args);
        const rows = t.sessionId ? await deps.history(t.sessionId) : [];
        const history = page(rows, input.limit, input.order, input.history_cursor);
        const replies = page(t.replies.map((reply, i) => ({ ...reply, id: String(i) })), input.limit, input.order, input.replies_cursor);
        const clean = (text: string) => scrub(text).replaceAll(t.key, '[clé]');
        return {
          ...summary(t),
          history: { items: bodies(history.items, input.full_bodies, clean), next_cursor: history.next_cursor },
          replies: { items: bodies(replies.items, input.full_bodies, clean), next_cursor: replies.next_cursor },
        };
      }
      case 'list_threads': {
        const input = parse(z.object({
          cursor: string.optional(), limit: threadLimit, since: z.iso.datetime({ offset: true }).optional(), state: z.enum(THREAD_STATES).optional(),
        }), args);
        const after = input.cursor === undefined ? null : decodeThreadCursor(input.cursor);
        const since = input.since === undefined ? -Infinity : Date.parse(input.since);
        const rows = state.threads
          .filter(t => (!input.state || t.state === input.state) && Date.parse(t.updatedAt) >= since)
          .sort((a, b) => (keyBefore(threadKey(b), threadKey(a)) ? -1 : 1));
        const ahead = after ? rows.filter(t => keyBefore(threadKey(t), after)) : rows;
        const items = ahead.slice(0, input.limit);
        return { threads: items.map(summary), total: rows.length, next_cursor: ahead.length > input.limit ? threadCursor(items.at(-1)!) : null };
      }
      case 'read_project_chat': {
        const input = parse(z.object({ cursor: string.optional(), limit: pageLimit, order: pageOrder, full_bodies: z.boolean().default(false) }), args);
        const result = page(state.messages, input.limit, input.order, input.cursor);
        return { messages: messageViews(result.items, input.full_bodies), next_cursor: result.next_cursor };
      }
      case 'read_messages_by_id': {
        const input = parse(z.object({ message_ids: z.array(string).min(1).max(8), full_bodies: z.boolean().default(false) }), args);
        const wanted = new Set(input.message_ids);
        return { messages: messageViews(state.messages.filter(row => wanted.has(row.id)), input.full_bodies) };
      }
      case 'read_pending': {
        const input = parse(z.object({ kind: z.enum(PENDING_KINDS), cursor: string.optional(), limit: pageLimit }), args);
        const result = page(pending(input.kind), input.limit, 'oldest_first', input.cursor);
        return { items: result.items, next_cursor: result.next_cursor };
      }
      case 'rename_thread': {
        const t = target();
        t.title = parse(string, args.title);
        t.updatedAt = now();
        return summary(t);
      }
      case 'set_thread_resolved': return resolveThread(target().id, parse(z.boolean(), args.resolved));
      case 'set_thread_reminder': {
        const t = target();
        const days = parse(z.number().min(0).max(30), args.days);
        t.reminderAt = days ? later(days * 86400000) : null;
        return { thread_id: t.id, reminder_at: t.reminderAt };
      }
      case 'switch_model': {
        const t = target();
        const patch = parse(z.object({ model: string.optional(), effort: string.optional() }), args);
        if (patch.model) patch.model = await knownModel(t.provider, patch.model);
        Object.assign(t, patch);
        return summary(t);
      }
      case 'send_later': {
        const at = parse(z.iso.datetime({ offset: true }), args.at);
        const schedule = { id: id('timer'), kind: 'once' as const, text: parse(string, args.text), at: new Date(at).toISOString(), cron: null, thread: null, lastFiredAt: null, createdAt: now() };
        state.schedules.push(schedule);
        return { schedule_id: schedule.id };
      }
      case 'create_routine': {
        const cron = parse(string, args.cron);
        parseCron(cron);
        const input = parse(threadInput, args);
        const schedule = { id: id('routine'), kind: 'cron' as const, text: '', at: null, cron, thread: { ...input, provider: input.provider ?? 'auto' as const }, lastFiredAt: null, createdAt: now() };
        state.schedules.push(schedule);
        return { routine_id: schedule.id };
      }
      case 'delete_routine': {
        const routine = find(state.schedules.filter(s => s.kind === 'cron'), args.routine_id, 'Routine');
        state.schedules.splice(state.schedules.indexOf(routine), 1);
        return { routine_id: routine.id };
      }
      case 'list_routines': return state.schedules.filter(s => s.kind === 'cron' && !s.stoppedAt);
      case 'lookup': return lookup(parse(string, args.question), check);
      case 'read_memory': return { ...store.memory.read(args.subject), subjects: store.memory.subjects() };
      case 'update_memory': return store.memory.write(args.subject, parse(z.string(), args.text), parse(index, args.revision), now());
      case 'get_project_settings': return state.settings;
      case 'update_project_settings': {
        const names: Record<string, keyof Settings> = { orchestrator_provider: 'orchestratorProvider', orchestrator_model: 'orchestratorModel', default_provider: 'defaultProvider', default_models: 'defaultModels', recycle_after: 'recycleAfter' };
        return applySettings(Object.fromEntries(Object.entries(args).map(([key, value]) => [names[key] ?? key, value])), false);
      }
      case 'list_providers': return Promise.all((await deps.providers(orch.userId)).map(async status => {
        const { DEFAULT, OPTIONS, warning } = await deps.modelCatalog(status.provider, orch.userId);
        const configured = state.settings.defaultModels[status.provider];
        const defaultModel = status.provider === 'mistral'
          ? (configured ? matchModel(OPTIONS, configured) : DEFAULT) || null
          : configured ?? DEFAULT;
        const modelDetails = status.provider === 'mistral' ? OPTIONS.map(({ value, label, description }) => ({ value, label, description })) : [];
        return {
          ...status, models: OPTIONS.map(model => model.value), defaultModel,
          ...(modelDetails.length ? { modelDetails } : {}),
          ...(warning ? { modelCatalogWarning: warning } : {}),
        };
      }));
      case 'list_devices': return (central ? dossiers() : [...new Set([root, ...state.settings.folders, ...deps.approvedFolders()].map(canonical))]).map(folder => ({ folder, allowed: allowed(folder) }));
      case 'suggest_connectors': {
        const connect = parse(z.object({ target: string, reconnect: z.boolean().default(false), reason: string.optional() }), args);
        return { message_id: add('orchestrator', connect.reason ?? '', { connect }).id };
      }
      case 'list_thread_connectors': {
        const t = target();
        if (!allowed(t.projectPath)) refuse(403, 'Dossier non autorisé.');
        return deps.connectors(t.projectPath);
      }
      case 'list_project_artifacts': {
        const limit = parse(z.number().int().min(1).max(100).default(25), args.limit);
        return deps.artifacts(root).slice().sort((a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? '')).slice(0, limit);
      }
      case 'list_deliverables': return state.deliverables;
      case 'update_deliverable': {
        const row = deliverableRow(state.deliverables, parse(deliverableInput, args));
        upsertDeliverable(state.deliverables, row);
        return row;
      }
      case 'propose_project_setup': {
        const input = parse(z.object({ instructions: string.optional(), threads: z.array(threadInput) }), args);
        return { message_id: add('orchestrator', '', { setup: { ...input, status: 'pending' } }).id };
      }
      case 'no_reply_needed': {
        const reason = parse(z.enum(['nothing_to_add', 'not_for_me', 'holding_updates']), args.reason);
        if (reason === 'holding_updates') {
          orch.holdingUntil ??= later(600000);
          orch.heldUpdates.push(...currentBatch.filter(event => !orch.heldUpdates.includes(event)));
        }
        return { reason };
      }
      default: return refuse(403, 'Outil interdit pour l’orchestrateur.');
    }
  }
  return {
    tick,
    cancelScheduled(kind: unknown, id: unknown) {
      if (kind === 'reminder') thread(id).reminderAt = null;
      else {
        if (kind !== 'once' && kind !== 'cron') refuse(400, 'Type de tâche inconnu.');
        find(state.schedules.filter(item => item.kind === kind), id, 'Tâche').stoppedAt = now();
      }
      save();
      return { ok: true };
    },
    deleteScheduled(kind: unknown, id: unknown) {
      if (kind !== 'once' && kind !== 'cron') refuse(400, 'Type de tâche inconnu.');
      const schedule = find(state.schedules.filter(item => item.kind === kind), id, 'Tâche');
      if (!schedule.stoppedAt && !(schedule.kind === 'once' && schedule.lastFiredAt)) refuse(409, 'Arrêtez la tâche avant de la supprimer.');
      state.schedules.splice(state.schedules.indexOf(schedule), 1);
      save();
      return { ok: true };
    },
    async state(userId: number | null) {
      const providers = await deps.providers(userId);
      const date = deps.now();
      const schedules = state.schedules.map(schedule => ({
        ...schedule,
        nextRunAt: schedule.stoppedAt ? null : schedule.cron ? parseCron(schedule.cron).next(date, schedule.lastFiredAt) : schedule.lastFiredAt ? null : schedule.at,
      }));
      return structuredClone({ ...state, schedules, providers, memory: store.memory.read(), memorySubjects: store.memory.subjects(), artifacts: deps.artifacts(root), files: store.files(), storage: store.storage(),
        central, dossiers: central ? dossiers().map(folder => ({ path: folder, selected: allowed(folder) })) : [] });
    },
    postUserMessage(text: string, userId: number | null, uploads?: ChatMessage['uploads']) {
      const row = userMessage(text, userId);
      if (uploads?.length) row.uploads = uploads;
      wake('message', 'principal', row.text, { messageId: row.id });
      return row;
    },
    async session(userId: number | null) {
      if (userId !== null && userId !== orch.userId) {
        orch.userId = userId;
        save();
      }
      if (!validSession(orch.chatSessionId)) {
        const p = await provider(state.settings.orchestratorProvider);
        ensureChat(p);
        save();
      }
      return { sessionId: orch.chatSessionId, provider: orch.chatProvider };
    },
    sessionId: () => orch.chatSessionId,
    async chatHistory() {
      await recoverPreviousPosts();
      return state.messages.filter(isChatMessage).map(m => {
        const decisions = state.decisions.filter(d => m.decisionIds.includes(d.id));
        const card = m.widget || decisions.length || m.attachments.length ? { widget: m.widget, decisions, outputs: m.attachments, messageId: m.id, ...(m.threadId ? { threadId: m.threadId } : {}) } : undefined;
        return {
          id: m.id, timestamp: m.at, sessionId: orch.chatSessionId!, provider: orch.chatProvider!,
          role: m.author === 'user' ? 'user' as const : 'assistant' as const, kind: 'text' as const,
          content: !m.posted && decisions.some(d => d.question === m.text) ? '' : m.author === 'orchestrator' && m.posted ? m.text.replace(EMPTY_CITATION_SUFFIX, '').trimEnd() : m.text,
          images: m.uploads?.filter(isImageAttachmentDescriptor), files: m.uploads?.filter(file => !isImageAttachmentDescriptor(file)),
          agentCard: card,
        };
      });
    },
    async call(key: string, tool: string, input: unknown) {
      const threadOwner = state.threads.find(t => t.key === key);
      const token = generation;
      const check = () => {
        if (orch.key !== key || !orch.running || token !== generation) refuse(403, 'Invalid session key, or the coordinator is not active. Use the key from your own wake or first message.');
      };
      if (!threadOwner) check();
      const args = parse(z.record(z.string(), z.unknown()), input);
      const result = threadOwner ? threadCall(threadOwner, tool, args) : await orchestratorCall(tool, args, check);
      if (!tool.startsWith('list_') && !tool.startsWith('read_') && !tool.startsWith('get_')) save();
      if (orch.chatSessionId && ['post_message', 'edit_message', 'post_widget', 'update_widget', 'ask_decision', 'post_thread_card', 'close_decision'].includes(tool)) deps.chatChanged(orch.chatSessionId);
      return structuredClone(result);
    },
    verifySessionRole(sessionKey: string, profile: 'fil' | 'coordinateur', caseRoot?: string) {
      const threadOwner = state.threads.find(t => t.key === sessionKey);
      if (profile === 'coordinateur') {
        if (threadOwner) return { ok: false as const, reason: 'role_mismatch' as const };
        if (orch.key !== sessionKey) return { ok: false as const, reason: 'invalid_session_key' as const };
        if (!orch.running) return { ok: false as const, reason: 'inactive_session' as const };
        return { ok: true as const };
      }
      if (orch.key === sessionKey) return { ok: false as const, reason: 'role_mismatch' as const };
      if (!threadOwner) return { ok: false as const, reason: 'invalid_session_key' as const };
      if (threadOwner.projectPath !== canonical(caseRoot ?? root)) return { ok: false as const, reason: 'wrong_folder' as const };
      return { ok: true as const };
    },
    chooseDecision: (decisionId: string, option: number) => close(decision(decisionId), option, 'user'),
    widgetAction(messageId: string, actionId: string, text?: string) {
      const card = message(messageId).widget ?? refuse(400, 'Carte widget requise.');
      actionId = parse(string, actionId);
      if (card.type === 'buttons' && !card.buttons?.some(b => b.action_id === actionId)) refuse(400, 'Bouton inconnu.');
      card.state = { clicked: actionId, text, at: now() };
      wake('widget_action', 'principal', text ?? actionId, { messageId, attrs: { action_id: actionId } });
      return card.state;
    },
    approval(messageId: string, allow: boolean) {
      parse(z.boolean(), allow);
      const a = message(messageId).approval;
      if (!a || a.status !== 'pending') refuse(400, 'Autorisation absente ou déjà traitée.');
      const t = thread(a.threadId);
      if (!t.sessionId || !deps.pending(t.sessionId).some(r => r.requestId === a.requestId)) refuse(400, 'Autorisation expirée.');
      deps.resolve(a.requestId, allow);
      a.status = allow ? 'allowed' : 'denied';
      pollApprovals(t);
      wake('approval', 'principal', a.status, { messageId, threadId: t.id });
      return a;
    },
    folder(messageId: string, allow: boolean) {
      parse(z.boolean(), allow);
      const request = message(messageId).folderRequest;
      if (!request || request.status !== 'pending') refuse(400, 'Demande de dossier absente ou déjà traitée.');
      request.status = allow ? 'allowed' : 'denied';
      if (allow && !state.settings.folders.includes(request.folder)) state.settings.folders.push(request.folder);
      if (!allow && request.threadId) stopped(thread(request.threadId));
      wake('folder_access', 'principal', request.folder, { messageId, threadId: request.threadId ?? undefined, attrs: { status: request.status } });
      drain();
      return request;
    },
    async setup(messageId: string, accept: boolean) {
      parse(z.boolean(), accept);
      const proposal = message(messageId).setup;
      if (!proposal || proposal.status !== 'pending') refuse(400, 'Proposition absente ou déjà traitée.');
      const prepared = accept ? await Promise.all(proposal.threads.map(t =>
        prepareThread({ ...t, ack_project: t.title, ack_thread: t.title }, proposal.instructions))) : [];
      if (proposal.status !== 'pending') refuse(400, 'Proposition déjà traitée.');
      proposal.status = accept ? 'accepted' : 'declined';
      if (accept && proposal.instructions) state.settings.instructions = proposal.instructions;
      prepared.forEach(addThread);
      wake('setup', 'principal', proposal.status, { messageId });
      drain();
      return proposal;
    },
    react(messageId: string, emoji: string, on: boolean) {
      const row = message(messageId);
      reaction(row, 'user', parse(string, emoji), parse(z.boolean(), on));
      wake('reaction', 'principal', emoji, { messageId, attrs: { on: String(on) } });
      return row.reactions;
    },
    addFile(name: unknown, content: unknown) {
      const data = parse(z.object({ name: string, content: z.string().max(20_000_000) }), { name, content });
      return { path: store.addFile(data.name, Buffer.from(data.content, 'base64')) };
    },
    updateSettings: (patch: unknown) => applySettings(patch, true),
    updateMemory: (text: string, revision: number, subject?: unknown) => store.memory.write(subject, parse(z.string(), text), parse(index, revision), now()),
    updateDeliverable(deliverableId: string, status: Deliverable['state']) {
      const row = find(state.deliverables, deliverableId, 'Livrable');
      row.state = parse(z.enum(['brouillon', 'a_relire', 'valide']), status);
      row.updatedAt = now();
      save();
      return row;
    },
    resolveThread(threadId: string, resolved: boolean) {
      resolved = parse(z.boolean(), resolved);
      thread(threadId);
      for (const deliverable of state.deliverables.filter(d => d.threadId === threadId)) {
        if (resolved && deliverable.state !== 'valide') {
          deliverable.state = 'valide';
          deliverable.updatedAt = now();
        } else if (!resolved && deliverable.state === 'valide') {
          deliverable.state = 'a_relire';
          deliverable.updatedAt = now();
        }
      }
      return resolveThread(threadId, resolved);
    },
    async stopThread(threadId: string) {
      const t = thread(threadId);
      const run = runs.get(t.id);
      if (active(t) && t.sessionId && !await deps.abort(t.provider, t.sessionId) && deps.isProcessing(t.sessionId)) refuse(400, 'Impossible d’arrêter le tour.');
      if (runs.get(t.id) === run && t.state !== 'stopped') stopped(t);
      drain();
      return summary(t);
    },
    dream,
    recycle() {
      if (orch.running) manualRecycle = true;
      else {
        for (const provider of RUNNABLE_PROVIDERS) delete providerSuspensions[provider];
        waitingForQuota = false;
        holdInFlight = false;
        for (const thread of state.threads) retry(thread);
        resetSession('manual');
        save();
        drain();
        pump();
      }
      return { recycled: true };
    },
  };
}

export function createOrchestratorService(deps: OrchestratorDependencies) {
  const projects = new Map<string, ReturnType<typeof projectService>>();
  let centralKey: string | null = null;
  let centralSource: string | null = null;
  function centralRoot() {
    if (!deps.centralRoot) return refuse(404, 'Agent central indisponible.');
    const wanted = typeof deps.centralRoot === 'function' ? deps.centralRoot() : deps.centralRoot;
    if (!centralKey || wanted !== centralSource) {
      if (centralKey) projects.delete(centralKey);
      mkdirSync(path.join(wanted, '.piecemaker'), { recursive: true });
      writeFileSync(path.join(wanted, '.piecemaker', 'agent-central'), '');
      centralSource = wanted;
      centralKey = canonical(wanted);
      try { deps.prepareCentral?.(centralKey); } catch (error) { console.warn('[piecemaker] Brain :', error); }
    }
    return centralKey;
  }
  function project(root: string) {
    const key = canonical(root);
    let current = projects.get(key);
    if (!current) {
      current = projectService(key, deps, Boolean(deps.centralRoot) && key === centralRoot());
      projects.set(key, current);
    }
    return current;
  }
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    start() {
      if (timer) return;
      let loaded = false;
      const load = () => {
        try {
          for (const folder of [...deps.approvedFolders(), ...(deps.centralRoot ? [centralRoot()] : [])]) {
            if (existsSync(path.join(folder, '.piecemaker', 'orchestrateur', 'etat.json'))) project(folder);
          }
          loaded = true;
        } catch (error) {
          console.warn('[piecemaker] Orchestrateur : dossiers pas encore lisibles', error);
        }
      };
      load();
      timer = setInterval(() => {
        if (!loaded) load();
        for (const current of projects.values()) {
          try { current.tick(); } catch (error) { console.warn('[piecemaker] Orchestrateur :', error); }
        }
      }, 3000);
      timer.unref();
    },
    stop() { clearInterval(timer); timer = undefined; },
    verifyUnifiedSessionRole(root: string, sessionKey: string, profile: 'fil' | 'coordinateur', caseRoot?: string) {
      const folder = canonical(root);
      if (!projects.has(folder) && !existsSync(path.join(folder, '.piecemaker', 'orchestrateur', 'etat.json'))) {
        return { ok: false as const, reason: 'invalid_session_key' as const };
      }
      return project(folder).verifySessionRole(sessionKey, profile, caseRoot);
    },
    centralRoot,
    isCentral: (root: string) => Boolean(deps.centralRoot) && canonical(root) === centralRoot(),
    central: () => ({ project: centralRoot(), sessionId: project(centralRoot()).sessionId() }),
    async centralSession(userId: number | null = null) {
      const root = centralRoot();
      return { project: root, ...await project(root).session(userId) };
    },
    state: (root: string, userId: number | null = null) => project(root).state(userId),
    async call(root: string, sessionKey: string, tool: string, args: unknown = {}) {
      const folder = canonical(root);
      if (!projects.has(folder) && !existsSync(path.join(folder, '.piecemaker', 'orchestrateur', 'etat.json'))) {
        refuse(403, 'Unknown session key. Use the key from the wake or the first message.');
      }
      return project(folder).call(sessionKey, tool, args);
    },
    postUserMessage: (root: string, text: string, userId: number | null = null, uploads?: ChatMessage['uploads']) => project(root).postUserMessage(text, userId, uploads),
    session: (root: string, userId: number | null = null) => project(root).session(userId),
    sessionId(root: string) {
      const folder = canonical(root);
      return projects.has(folder) || existsSync(path.join(folder, '.piecemaker', 'orchestrateur', 'etat.json')) ? project(folder).sessionId() : null;
    },
    chatHistory(root: string, sessionId: string) {
      return this.sessionId(root) === sessionId ? project(root).chatHistory() : null;
    },
    chooseDecision: (root: string, decisionId: string, option: number) => project(root).chooseDecision(decisionId, option),
    widgetAction: (root: string, messageId: string, actionId: string, text?: string) => project(root).widgetAction(messageId, actionId, text),
    approval: (root: string, messageId: string, allow: boolean) => project(root).approval(messageId, allow),
    folder: (root: string, messageId: string, allow: boolean) => project(root).folder(messageId, allow),
    setup: (root: string, messageId: string, accept: boolean) => project(root).setup(messageId, accept),
    react: (root: string, messageId: string, emoji: string, on: boolean) => project(root).react(messageId, emoji, on),
    addFile: (root: string, name: unknown, content: unknown) => project(root).addFile(name, content),
    updateSettings: (root: string, patch: unknown) => project(root).updateSettings(patch),
    updateMemory: (root: string, text: string, revision: number, subject?: unknown) => project(root).updateMemory(text, revision, subject),
    updateDeliverable: (root: string, id: string, state: Deliverable['state']) => project(root).updateDeliverable(id, state),
    resolveThread: (root: string, threadId: string, resolved: boolean) => project(root).resolveThread(threadId, resolved),
    cancelScheduled: (root: string, kind: unknown, id: unknown) => project(root).cancelScheduled(kind, id),
    deleteScheduled: (root: string, kind: unknown, id: unknown) => project(root).deleteScheduled(kind, id),
    stopThread: (root: string, threadId: string) => project(root).stopThread(threadId),
    recycle: (root: string) => project(root).recycle(),
    dream: (root: string) => project(root).dream(),
  };
}
