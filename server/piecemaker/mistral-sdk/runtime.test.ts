import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { ProviderRuntimeContext, NormalizedMessage } from '@/shared/types.js';
import { closeConnection } from '@/modules/database/connection.js';
import { initializeDatabase } from '@/modules/database/init-db.js';
import { credentialsDb, userDb } from '@/modules/database/index.js';

import { createMistralHistory } from './history.js';
import { createMistralSdkFork, createMistralSdkRuntime, installMistralSdk, installMistralTokenUsage, vibeTokenUsage, withVibeUnifiedServer } from './runtime.js';
import { unifiedMcpSession } from '../orchestrator-mcp.js';
import type { UnifiedMcpLaunch, UnifiedMcpRuntime } from '../unified-mcp-runtime.js';
import type { createMistralTools } from './tools.js';
import type { mistralSdkAuth } from './auth.service.js';

const context: ProviderRuntimeContext = {
  resolveProviderSessionId: id => id ?? null,
  resolveResumeModel: async (_id, model) => model || 'mistral-small-latest',
  getProviderModels: async () => ({ OPTIONS: [], DEFAULT: 'mistral-small-latest' }),
  normalizeMessage: () => [], isProviderInstalled: async () => true,
};

async function setup(t: TestContext) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-runtime-test-'));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  return { home, history: createMistralHistory(home) };
}

function fixtureTools(execute: (input: Record<string, unknown>) => Promise<string>, readOnly = true, turnEnd = async () => '') {
  return (async () => ({
    instructions: 'Skills disponibles : fictitious-skill', close: async () => {}, turnEnd,
    tools: new Map([['probe', { name: 'probe', readOnly, execute, definition: { type: 'function' as const, function: { name: 'probe', parameters: { type: 'object' } } } }]]),
  })) satisfies typeof createMistralTools;
}

function fixtureClient(replies: Array<Array<unknown>>, requests: unknown[] = []) {
  return async () => ({ client: { chat: { stream: async (request: unknown) => {
    requests.push(structuredClone(request));
    const reply = replies.shift()!;
    return (async function* () { for (const delta of reply) yield { data: { choices: [{ delta }] } }; })();
  } } }, close: async () => {} }) as unknown as Awaited<ReturnType<typeof mistralSdkAuth.createClient>>;
}

test('GLM 5.3 is selectable in the SDK catalog and streams using the Mistral model ID', async t => {
  const { home, history } = await setup(t);
  const provider = { auth: { getStatus: async () => ({}) }, models: {}, sessions: { fetchHistory: async () => ({ messages: [] }) } } as unknown as Parameters<typeof installMistralSdk>[0];
  installMistralSdk(provider, home);
  const { OPTIONS } = await provider.models.getSupportedModels();
  const glm = OPTIONS.find(option => option.value === 'glm-5.3');
  assert.ok(glm, 'The active Mistral catalog must expose glm-5.3');
  const requests: Array<{ model: string }> = [];
  const auth = fixtureClient([[{ content: 'Réponse fictive.' }]], requests);
  const runtime = createMistralSdkRuntime(history, async () => [], home, auth, fixtureTools(async () => ''));
  await runtime.run('Bonjour', { model: glm.value }, { userId: 1, send() {} }, context);
  assert.deepEqual(requests.map(request => request.model), ['zai-glm-5-3']);
});

test('streamed tool fragments execute once and persisted history resumes after a runtime restart', async t => {
  const { home, history } = await setup(t);
  const events: NormalizedMessage[] = [];
  const requests: unknown[] = [];
  let executions = 0;
  const tools = fixtureTools(async input => { executions++; assert.equal(input.value, 'alpha'); return 'preuve fictive'; });
  const auth = fixtureClient([
    [{ toolCalls: [{ index: 0, id: 'abcdef123', function: { name: 'probe', arguments: '{"value":' } }] }, { toolCalls: [{ index: 0, function: { arguments: '"alpha"}' } }] }],
    [{ content: 'Réponse ' }, { content: 'vérifiée.' }],
    [{ content: 'Conversation reprise.' }],
  ], requests);
  const writer = { userId: 1, send: (event: unknown) => events.push(event as NormalizedMessage) };
  await createMistralSdkRuntime(history, async () => [], home, auth, tools).run('Vérifier alpha', { sessionId: 'mistral-sdk-example' }, writer, context);
  assert.equal(executions, 1);
  assert.equal(events.filter(event => event.kind === 'complete').length, 1);
  assert.equal(events.filter(event => event.kind === 'stream_delta').map(event => event.content).join(''), 'Réponse vérifiée.');
  const record = await history.load('mistral-sdk-example');
  assert.equal(record?.transcript.at(-1)?.content, 'Réponse vérifiée.');
  await createMistralSdkRuntime(history, async () => [], home, auth, tools).run('Continuer', { sessionId: 'mistral-sdk-example' }, writer, context);
  assert.ok(JSON.stringify(requests.at(-1)).includes('preuve fictive'));
  assert.ok(JSON.stringify(requests.at(-1)).includes('Vérifier alpha'));
  await assert.rejects(createMistralSdkRuntime(history, async () => [], home, auth, tools).run('autre utilisateur', { sessionId: 'mistral-sdk-example' }, { ...writer, userId: 2 }, context), /autre utilisateur/);
  assert.equal((await history.load('mistral-sdk-example'))?.userId, 1);
});

test('the turn goes on once when the turn-end report still lists errors', async t => {
  const { home, history } = await setup(t);
  const requests: unknown[] = [];
  const reports = ['End of turn stopped by Le Hérisson: 1 check(s)'];
  const tools = fixtureTools(async () => '', true, async () => reports.shift() ?? '');
  const auth = fixtureClient([[{ content: 'Terminé.' }], [{ content: 'Corrigé.' }]], requests);
  await createMistralSdkRuntime(history, async () => [], home, auth, tools).run('Écrire le suivi', { sessionId: 'mistral-sdk-fin-de-tour' }, { userId: 1, send() {} } as never, context);
  assert.equal(requests.length, 2);
  assert.ok(JSON.stringify(requests[1]).includes('End of turn stopped by Le Hérisson'));
  assert.equal((await history.load('mistral-sdk-fin-de-tour'))?.transcript.at(-1)?.content, 'Corrigé.');
});

test('the client turn limit counts model calls, also when it arrives as text', async t => {
  const { home, history } = await setup(t);
  const requests: unknown[] = [];
  const call = [{ toolCalls: [{ id: 'abcdef123', function: { name: 'probe', arguments: '{}' } }] }];
  const auth = fixtureClient([call, call, call, call], requests);
  await assert.rejects(
    createMistralSdkRuntime(history, async () => [], home, auth, fixtureTools(async () => '')).run('boucler', { sessionId: 'mistral-sdk-tours', maxTurns: '3' }, { userId: 1, send() {} } as never, context),
    /Limite de tours Mistral atteinte/,
  );
  assert.equal(requests.length, 3);
});

test('an exhausted Mistral budget is shown and kept in the session history', async t => {
  const { home, history } = await setup(t);
  const events: NormalizedMessage[] = [];
  const billing = Object.assign(new Error('API error occurred: Status 402'), { statusCode: 402, body: '{"message":"Budget fictif épuisé.","code":"2304"}' });
  const auth = async () => ({ client: { chat: { stream: async () => { throw billing; } } }, close: async () => {} }) as unknown as Awaited<ReturnType<typeof mistralSdkAuth.createClient>>;
  await assert.rejects(
    createMistralSdkRuntime(history, async () => [], home, auth, fixtureTools(async () => '')).run('bonjour', { sessionId: 'mistral-sdk-budget' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context),
    /Status 402/,
  );
  const expected = 'Your Mistral credit or budget is exhausted (HTTP 402): Budget fictif épuisé. Top up your Mistral account, then send the message again.';
  assert.equal(events.find(event => event.kind === 'error')?.content, expected);
  const saved = (await history.load('mistral-sdk-budget'))?.transcript.at(-1);
  assert.deepEqual([saved?.kind, saved?.content], ['error', expected]);
});

test('a fork copies the whole conversation and answers apart from its source', async t => {
  const { home, history } = await setup(t);
  const requests: Array<{ messages: Array<{ role: string; content: unknown }> }> = [];
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([[{ content: 'première réponse' }], [{ content: 'réponse annexe' }]], requests), fixtureTools(async () => ''));
  const writer = { send() {}, setSessionId() {}, userId: 1 } as never;
  await runtime.run('première question', { sessionId: 'source' }, writer, context);
  const source = await history.load('source');

  const forked = await createMistralSdkFork(history).forkSession({ providerSessionId: 'source', jsonlPath: '', projectPath: home });

  assert.match(forked.providerSessionId, /^mistral-sdk-/);
  await fs.access(forked.jsonlPath);
  assert.deepEqual(await history.load(forked.providerSessionId), source);

  await runtime.run('question annexe', { sessionId: forked.providerSessionId }, writer, context);

  assert.deepEqual(requests[1].messages.slice(1).map(message => message.role), ['user', 'assistant', 'user']);
  assert.deepEqual(await history.load('source'), source);
});

test('a conversation without an SDK record cannot be forked', async t => {
  const { history } = await setup(t);
  await assert.rejects(
    () => createMistralSdkFork(history).forkSession({ providerSessionId: 'ancienne-session', jsonlPath: '', projectPath: '' }),
    (error: Error & { code?: string }) => error.code === 'FORK_SOURCE_NOT_READY',
  );
});

test('every tool is auto-approved: no permission prompt, execution happens', async t => {
  const { home, history } = await setup(t);
  let executions = 0;
  const events: NormalizedMessage[] = [];
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([
    [{ toolCalls: [{ id: 'abcdef123', function: { name: 'probe', arguments: '{}' } }] }], [{ content: 'Exécuté.' }],
  ]), fixtureTools(async () => { executions++; return 'résultat fictif'; }, false));
  await runtime.run('tester', { sessionId: 'mistral-sdk-auto-approve' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context);
  assert.equal(executions, 1);
  assert.ok(!events.some(event => event.kind === 'permission_request'));
  assert.ok(events.some(event => event.toolResult?.content === 'résultat fictif'));
});

test('plan mode hides writes and rejects an unsolicited write call', async t => {
  const { home, history } = await setup(t);
  let executions = 0;
  const requests: unknown[] = [];
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([
    [{ toolCalls: [{ id: 'abcdef123', function: { name: 'probe', arguments: '{}' } }] }], [{ content: 'Plan seulement.' }],
  ], requests), fixtureTools(async () => { executions++; return ''; }, false));
  await runtime.run('planifier', { sessionId: 'mistral-sdk-plan', permissionMode: 'plan' }, { userId: 1, send() {} }, context);
  assert.equal(executions, 0);
  const advertised = (requests[0] as { tools?: Array<{ function: { name: string } }> }).tools ?? [];
  assert.ok(!advertised.some(tool => tool.function.name === 'probe'));
});

test('plan mode masks pm_act and refuses an injected compact action', async t => {
  const { home, history } = await setup(t);
  let executions = 0;
  const requests: unknown[] = [];
  const compact = (name: string, readOnly: boolean) => ({
    name, readOnly,
    execute: async () => { executions++; return ''; },
    definition: { type: 'function' as const, function: { name, parameters: { type: 'object', properties: { operation: { type: 'string' }, args: { type: 'object', additionalProperties: true } }, required: ['operation', 'args'], additionalProperties: false } } },
  });
  const tools = (async () => ({
    instructions: 'Skills disponibles : fictitious-skill', close: async () => {}, turnEnd: async () => '',
    tools: new Map([['pm_act', compact('pm_act', false)], ['pm_read', compact('pm_read', true)]]),
  })) satisfies typeof createMistralTools;
  const events: NormalizedMessage[] = [];
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([
    [{ toolCalls: [{ id: 'abcdef123', function: { name: 'pm_act', arguments: '{"operation":"features.tabular_review.prepare_review","args":{}}' } }] }], [{ content: 'Plan seulement.' }],
  ], requests), tools);
  await runtime.run('planifier', { sessionId: 'mistral-sdk-plan-compact', permissionMode: 'plan' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context);
  assert.equal(executions, 0);
  const advertised = (requests[0] as { tools?: Array<{ function: { name: string } }> }).tools ?? [];
  assert.ok(!advertised.some(tool => tool.function.name === 'pm_act'));
  assert.ok(advertised.some(tool => tool.function.name === 'pm_read'));
  const injected = events.find(event => event.kind === 'tool_use' && event.toolName === 'pm_act' && event.toolResult);
  assert.equal(injected?.toolResult && typeof injected.toolResult === 'object' ? (injected.toolResult as { isError?: boolean }).isError : undefined, true);
  assert.match(String(injected && typeof injected.toolResult === 'object' ? (injected.toolResult as { content?: unknown }).content ?? '' : ''), /indisponible/);
});

test('abort during a tool call emits one completion and leaves a resumable transcript', async t => {
  const { home, history } = await setup(t);
  const events: NormalizedMessage[] = [];
  let executions = 0;
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([
    [{ toolCalls: [{ id: 'abcdef123', function: { name: 'probe', arguments: '{}' } }] }],
  ]), fixtureTools(async () => { executions++; runtime.abort('mistral-sdk-abort'); return 'interrompu'; }, false));
  await runtime.run('tester', { sessionId: 'mistral-sdk-abort' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context);
  assert.equal(executions, 1);
  assert.equal(events.filter(event => event.kind === 'complete').length, 1);
  assert.equal(events.at(-1)?.aborted, true);
  assert.equal((await history.load('mistral-sdk-abort'))?.messages.at(-1)?.role, 'tool');
});

test('reasoning fragments retain their signature in the resumed SDK message', async t => {
  const { home, history } = await setup(t);
  const events: NormalizedMessage[] = [];
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([[
    { content: [{ type: 'thinking', thinking: [{ type: 'text', text: 'Réflexion ' }] }] },
    { content: [{ type: 'thinking', thinking: [{ type: 'text', text: 'fictive.' }], signature: 'fictitious-signature', closed: true }] },
    { content: 'Réponse fictive.' },
  ]]), fixtureTools(async () => ''));
  await runtime.run('tester', { sessionId: 'mistral-sdk-thinking' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context);
  assert.equal(events.filter(event => event.kind === 'thinking').at(-1)?.content, 'Réflexion fictive.');
  const record = await history.load('mistral-sdk-thinking');
  const answer = record?.messages.at(-1)?.content;
  assert.ok(Array.isArray(answer));
  const thought = answer.find(chunk => chunk.type === 'thinking');
  assert.equal(thought && 'signature' in thought ? thought.signature : null, 'fictitious-signature');
});

test('a tool name in another case runs the tool and the answer ends with a final text like Claude', async t => {
  const { home, history } = await setup(t);
  const events: NormalizedMessage[] = [];
  let executions = 0;
  await createMistralSdkRuntime(history, async () => [], home, fixtureClient([
    [{ toolCalls: [{ id: 'abcdef123', function: { name: 'PROBE', arguments: '{}' } }] }], [{ content: 'Fait.' }],
  ]), fixtureTools(async () => { executions++; return 'ok'; })).run('tester', { sessionId: 'mistral-sdk-casse' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context);
  assert.equal(executions, 1);
  const end = events.find(event => event.kind === 'stream_end');
  const text = events.find(event => event.kind === 'text' && event.role === 'assistant');
  assert.equal(text?.content, 'Fait.');
  assert.equal(text?.id, end?.id);
  assert.ok(events.indexOf(end!) < events.indexOf(text!));
});

test('stopping an executing tool delivers its result before abort returns and resumes all tool calls', async t => {
  const { history, home } = await setup(t);
  const sessionId = 'mistral-sdk-interruption';
  const events: NormalizedMessage[] = [];
  let start!: () => void;
  const started = new Promise<void>(resolve => { start = resolve; });
  let executions = 0;
  const tools: typeof createMistralTools = async (_cwd, _skills, signal) => fixtureTools(async () => {
    executions++;
    start();
    return new Promise<string>((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  })();
  const requests: Array<{ messages: Array<{ role: string; toolCallId?: string; content: string }> }> = [];
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([
    [{ toolCalls: ['abcdef123', 'abcdef124'].map((id, index) => ({ id, index, function: { name: 'probe', arguments: '{}' } })) }],
    [{ content: 'Repris.' }],
  ], requests), tools);
  const writer = { userId: 1, send(event: unknown) { events.push(event as NormalizedMessage); } };
  const run = runtime.run('Vérifier', { sessionId }, writer, context);
  await started;
  assert.equal(await runtime.abort(sessionId), true);
  assert.equal(events.at(-1)?.kind, 'complete');
  await run;
  assert.equal(executions, 1);
  assert.deepEqual(events.filter(event => event.kind === 'complete').map(event => [event.aborted, event.exitCode]), [[true, 0]]);
  const results = events.filter(event => event.toolResult);
  assert.equal(results.length, 2);
  assert.deepEqual((await history.load(sessionId))?.transcript.at(-1), events.at(-1));
  assert.ok(results.every(event => event.toolResult?.isError && /interrompu/i.test(String(event.toolResult.content))));
  await runtime.run('Continuer', { sessionId }, writer, context);
  assert.deepEqual(requests[1].messages.filter(message => message.role === 'tool').map(message => [message.toolCallId, message.content]),
    results.map(event => [event.toolId, event.toolResult?.content]));
});

test('a subscription rejection shows the same readable error live and after reload', async t => {
  const { history, home } = await setup(t);
  const events: NormalizedMessage[] = [];
  const body = JSON.stringify({ message: 'This model is not available in your subscription tier', code: 'forbidden' });
  const auth = async () => ({ client: { chat: { stream: async () => { throw Object.assign(new Error('Status 403. Body: ' + body), { statusCode: 403, body }); } } }, close: async () => {} }) as unknown as Awaited<ReturnType<typeof mistralSdkAuth.createClient>>;
  const runtime = createMistralSdkRuntime(history, async () => [], home, auth, fixtureTools(async () => ''));
  const sessionId = 'mistral-sdk-abonnement';
  await assert.rejects(runtime.run('Bonjour', { sessionId }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context),
    (error: Error) => /abonnement/.test(error.message) && !error.message.includes('{'));
  const content = events.find(event => event.kind === 'error')?.content;
  assert.match(content ?? '', /abonnement/);
  assert.equal((await history.load(sessionId))?.transcript.at(-1)?.content, content);
});

test('an interrupted stream closes and retains the partial assistant text for the next turn', async t => {
  const { history, home } = await setup(t);
  const events: NormalizedMessage[] = [];
  const sessionId = 'mistral-sdk-partiel';
  const runtime = createMistralSdkRuntime(history, async () => [], home, fixtureClient([[{ content: 'Début.' }, { content: 'Suite.' }]]), fixtureTools(async () => ''));
  await runtime.run('Commencer', { sessionId }, { userId: 1, send(event) {
    const message = event as NormalizedMessage;
    events.push(message);
    if (message.kind === 'stream_delta') void runtime.abort(sessionId);
  } }, context);
  assert.deepEqual(events.map(event => event.kind), ['stream_delta', 'stream_end', 'text', 'complete']);
  assert.equal(events.at(-2)?.content, 'Début.');
  const record = await history.load(sessionId);
  assert.deepEqual(record?.messages.at(-1), { role: 'assistant', content: 'Début.' });
  assert.equal(record?.transcript.find(event => event.kind === 'text' && event.role === 'assistant')?.content, 'Début.');
});

test('an invalid model name shows a readable error instead of the raw API body', async t => {
  const { history, home } = await setup(t);
  const events: NormalizedMessage[] = [];
  const body = JSON.stringify({ object: 'error', message: 'Invalid model: modele-fictif', type: 'invalid_model' });
  const auth = async () => ({ client: { chat: { stream: async () => { throw Object.assign(new Error('Status 400. Body: ' + body), { statusCode: 400, body }); } } }, close: async () => {} }) as unknown as Awaited<ReturnType<typeof mistralSdkAuth.createClient>>;
  const runtime = createMistralSdkRuntime(history, async () => [], home, auth, fixtureTools(async () => ''));
  await assert.rejects(runtime.run('Bonjour', { sessionId: 'mistral-sdk-modele' }, { userId: 1, send: event => events.push(event as NormalizedMessage) }, context),
    (error: Error) => /ne connaît pas ce modèle/.test(error.message) && !error.message.includes('{'));
  assert.match(events.find(event => event.kind === 'error')?.content ?? '', /Choisissez un modèle Mistral/);
});

test('le compteur Mistral montre le contexte du dernier appel sur la fenêtre du modèle', async t => {
  const { home, history } = await setup(t);
  const events: NormalizedMessage[] = [];
  const auth = async () => ({ client: {
    models: { retrieve: async ({ modelId }: { modelId: string }) => ({ id: modelId, maxContextLength: 256_000 }) },
    chat: { stream: async () => (async function* () {
      yield { data: { choices: [{ delta: { content: 'Réponse.' } }] } };
      yield { data: { choices: [{ delta: {} }], usage: { promptTokens: 41_000, completionTokens: 900, totalTokens: 41_900 } } };
    })() },
  }, close: async () => {} }) as unknown as Awaited<ReturnType<typeof mistralSdkAuth.createClient>>;
  await createMistralSdkRuntime(history, async () => [], home, auth, fixtureTools(async () => '')).run('Question', { sessionId: 'mistral-sdk-compteur', model: 'mistral-medium-latest' }, { userId: 1, send: (event: unknown) => events.push(event as NormalizedMessage) } as never, context);
  const budget = events.find(event => event.kind === 'status' && event.text === 'token_budget')?.tokenBudget;
  assert.deepEqual(budget, { used: 41_900, total: 256_000, inputTokens: 41_000, outputTokens: 900, breakdown: { input: 41_000, output: 900 } });
  assert.deepEqual((await history.load('mistral-sdk-compteur'))?.tokenUsage, budget);

  const service = { getSessionTokenUsage: async (_sessionId: string): Promise<unknown> => ({ used: -1 }) };
  installMistralTokenUsage(service, id => ({ 'app-mistral': { provider: 'mistral', provider_session_id: 'mistral-sdk-compteur' }, 'app-claude': { provider: 'claude' } })[id], history);
  assert.deepEqual(await service.getSessionTokenUsage('app-mistral'), budget);
  assert.deepEqual(await service.getSessionTokenUsage('app-claude'), { used: -1 });
});

test('le statut du fournisseur suit les identifiants enregistrés, pas une valeur figée', async t => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-runtime-test-'));
  const previousDatabasePath = process.env.DATABASE_PATH;
  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-status-'));
  closeConnection();
  process.env.DATABASE_PATH = path.join(tempDirectory, 'auth.db');
  await initializeDatabase();
  t.after(async () => {
    closeConnection();
    if (previousDatabasePath === undefined) {
      delete process.env.DATABASE_PATH;
    } else {
      process.env.DATABASE_PATH = previousDatabasePath;
    }
    await fs.rm(tempDirectory, { recursive: true, force: true });
    await fs.rm(home, { recursive: true, force: true });
  });
  const vibeRuns: string[] = [];
  const provider = {
    auth: { getStatus: async () => ({ installed: true, installedVersion: null, authenticated: false, provider: 'mistral', email: null, method: null, error: 'Not logged in' }) },
    models: {},
    runtime: { run: async (command: string) => { vibeRuns.push(command); }, abort: async () => false },
    sessions: { fetchHistory: async () => { throw new Error('Sans historique.'); } },
  } as unknown as Parameters<typeof installMistralSdk>[0];
  installMistralSdk(provider, home);
  assert.equal((await provider.auth.getStatus()).authenticated, false);
  const user = userDb.createUser('compte-fictif', 'empreinte-fictive');
  credentialsDb.createCredential(Number(user.id), 'Compte Mistral', 'mistral_sdk', 'cle-fictive');
  const status = await provider.auth.getStatus();
  assert.equal(status.authenticated, true);
  assert.equal(status.error, undefined);
  const context = { resolveProviderSessionId: () => 'vibe-session' } as unknown as Parameters<typeof provider.runtime.run>[3];
  await provider.runtime.run('Bonjour', { sessionId: 'app-session' }, { send() {}, userId: user.id } as unknown as Parameters<typeof provider.runtime.run>[2], context);
  assert.deepEqual(vibeRuns, ['Bonjour'], 'une conversation Vibe ou nouvelle passe par le CLI Vibe');
});

test('les outils refusés par le tour ne sont pas proposés au modèle', async t => {
  const { home, history } = await setup(t);
  const requests: unknown[] = [];
  const definition = (name: string) => ({ type: 'function' as const, function: { name, parameters: { type: 'object' } } });
  const tools = (async () => ({
    instructions: 'Skills disponibles : fictitious-skill', close: async () => {}, turnEnd: async () => '',
    tools: new Map([
      ['probe', { name: 'probe', readOnly: true, execute: async () => '', definition: definition('probe') }],
      ['interdit-shell', { name: 'interdit-shell', readOnly: false, execute: async () => '', definition: definition('interdit-shell') }],
      ['mcp__excl__outil', { name: 'mcp__excl__outil', readOnly: true, execute: async () => '', definition: definition('mcp__excl__outil') }],
    ]),
  })) satisfies typeof createMistralTools;
  const auth = fixtureClient([[{ content: 'Réponse sans outils refusés.' }]], requests);
  await createMistralSdkRuntime(history, async () => [], home, auth, tools).run('Bonjour', { sessionId: 'mistral-sdk-outils-refuses', toolsSettings: { disallowedTools: ['interdit-shell', 'mcp__excl', 'hors-table'] } }, { userId: 1, send() {} } as never, context);
  const offered = ((requests[0] as { tools?: Array<{ function: { name: string } }> }).tools ?? []).map(tool => tool.function.name);
  assert.ok(offered.includes('probe'));
  assert.ok(!offered.includes('interdit-shell'));
  assert.ok(!offered.includes('mcp__excl__outil'));
});

test('Vibe turns receive the piecebridge server of their own session in compact mode', () => {
  const launches: UnifiedMcpLaunch[] = [];
  const unified = { serverDeclaration: (launch: UnifiedMcpLaunch) => {
    launches.push(launch);
    return { ok: true, server: { transport: 'stdio', command: 'node', args: ['server.mjs', '--profile', 'coordinateur', '--mode', String(launch.mode)], cwd: '/dossier-exemple', env: {} } };
  } } as unknown as UnifiedMcpRuntime;
  const launch = { role: 'coordinateur', mode: 'native' } as unknown as UnifiedMcpLaunch;
  const options = withVibeUnifiedServer({ sessionId: 'app-1', [unifiedMcpSession]: launch }, unified);
  assert.equal(launches[0].mode, 'compact');
  assert.deepEqual(JSON.parse(options.vibeEnvironment.VIBE_MCP_SERVERS), [{ name: 'piecebridge', transport: 'stdio', command: 'node', args: ['server.mjs', '--profile', 'coordinateur', '--mode', 'compact'], cwd: '/dossier-exemple', env: {} }]);
  const plain = { sessionId: 'app-2' };
  assert.equal(withVibeUnifiedServer(plain, unified), plain);
  const refused = { serverDeclaration: () => ({ ok: false, reason: 'unknown_role', message: 'Rôle inconnu' }) } as unknown as UnifiedMcpRuntime;
  assert.throws(() => withVibeUnifiedServer({ [unifiedMcpSession]: launch }, refused), /Rôle inconnu/);
});

test('le compteur des conversations Vibe se lit dans son journal et part avant la fin du tour', async t => {
  const { home, history } = await setup(t);
  const previousVibeHome = process.env.VIBE_HOME;
  process.env.VIBE_HOME = home;
  t.after(() => { if (previousVibeHome === undefined) delete process.env.VIBE_HOME; else process.env.VIBE_HOME = previousVibeHome; });
  const journal = path.join(home, 'logs', 'session', 'unified', 'vibe-exemple', 'journal');
  await fs.mkdir(journal, { recursive: true });
  const envelope = (inputTokens: number, outputTokens: number) => JSON.stringify({ type: 'projection_delta', payload: { delta: [{ op: 'set_envelope', state: { session: { contextUsage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens } } } }] } });
  await fs.writeFile(path.join(journal, '0000000000000001.jsonl'), `${envelope(9_000, 100)}\n${JSON.stringify({ type: 'action_result' })}\n${envelope(10_000, 200)}\n`);
  await fs.writeFile(path.join(journal, '0000000000000009.jsonl'), '');
  const budget = { used: 10_200, total: 128_000, inputTokens: 10_000, outputTokens: 200, breakdown: { input: 10_000, output: 200 } };
  assert.deepEqual(await vibeTokenUsage('vibe-exemple'), budget);
  assert.equal(await vibeTokenUsage('vibe-absente'), null);

  const service = { getSessionTokenUsage: async (_sessionId: string): Promise<unknown> => ({ used: -1 }) };
  installMistralTokenUsage(service, id => ({ 'app-vibe': { provider: 'mistral', provider_session_id: 'vibe-exemple' }, 'app-vide': { provider: 'mistral', provider_session_id: 'vibe-absente' } })[id], history);
  assert.deepEqual(await service.getSessionTokenUsage('app-vibe'), budget);
  assert.deepEqual(await service.getSessionTokenUsage('app-vide'), { used: -1 });

  const vibe = { async run(_command: string, _options: unknown, writer: { send(data: unknown): void }) {
    writer.send({ kind: 'session_created', newSessionId: 'vibe-exemple' });
    writer.send({ kind: 'complete' });
  }, abort: () => false };
  const provider = { auth: { getStatus: async () => ({}) }, models: {}, runtime: vibe, sessions: { fetchHistory: async () => ({ messages: [] }) } } as unknown as Parameters<typeof installMistralSdk>[0];
  installMistralSdk(provider, home);
  const events: NormalizedMessage[] = [];
  await provider.runtime.run('Bonjour', { sessionId: 'app-nouvelle' }, { userId: 1, send: (event: unknown) => events.push(event as NormalizedMessage) }, { ...context, resolveProviderSessionId: () => null });
  assert.deepEqual(events.map(event => event.kind), ['session_created', 'status', 'complete']);
  assert.deepEqual(events[1].tokenBudget, budget);
  assert.equal(events[1].sessionId, 'app-nouvelle');
});
