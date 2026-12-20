import { describe, expect, it, vi } from 'vitest';

const boundaries = vi.hoisted(() => {
  const blocked = () => {
    throw new Error('Un contrat MCP ne doit pas produire d’effet de bord.');
  };
  return {
    storeOpen: vi.fn(blocked),
    fileOpen: vi.fn(blocked),
    fileWrite: vi.fn(blocked),
    fileAppend: vi.fn(blocked),
    asyncFileOpen: vi.fn(blocked),
    asyncFileWrite: vi.fn(blocked),
    spawn: vi.fn(blocked),
    exec: vi.fn(blocked),
    execFile: vi.fn(blocked),
    spawnSync: vi.fn(blocked),
    execSync: vi.fn(blocked),
    execFileSync: vi.fn(blocked),
    fork: vi.fn(blocked),
    http: vi.fn(blocked),
    https: vi.fn(blocked),
    connect: vi.fn(blocked),
    fetch: vi.fn(blocked),
  };
});

vi.mock('better-sqlite3', () => ({ default: boundaries.storeOpen }));
vi.mock('node:fs', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs')>();
  const overrides = {
    openSync: boundaries.fileOpen,
    writeFileSync: boundaries.fileWrite,
    appendFileSync: boundaries.fileAppend,
  };
  return {
    ...actual,
    ...overrides,
    default: { ...actual, ...overrides },
  };
});
vi.mock('node:fs/promises', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  const overrides = { open: boundaries.asyncFileOpen, writeFile: boundaries.asyncFileWrite };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});
vi.mock('node:child_process', async importOriginal => {
  const actual = await importOriginal<typeof import('node:child_process')>();
  const overrides = {
    spawn: boundaries.spawn,
    exec: boundaries.exec,
    execFile: boundaries.execFile,
    spawnSync: boundaries.spawnSync,
    execSync: boundaries.execSync,
    execFileSync: boundaries.execFileSync,
    fork: boundaries.fork,
  };
  return {
    ...actual,
    ...overrides,
    default: { ...actual, ...overrides },
  };
});
vi.mock('node:http', async importOriginal => {
  const actual = await importOriginal<typeof import('node:http')>();
  const overrides = { request: boundaries.http };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});
vi.mock('node:https', async importOriginal => {
  const actual = await importOriginal<typeof import('node:https')>();
  const overrides = { request: boundaries.https };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});
vi.mock('node:net', async importOriginal => {
  const actual = await importOriginal<typeof import('node:net')>();
  const overrides = { connect: boundaries.connect };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});

describe('contrats relais MCP', () => {
  it('s’importe sans effet de bord et reste utilisable sans serveur', async () => {
    const stdoutWrite = vi.spyOn(process.stdout, 'write').mockImplementation(() => {
      throw new Error('Un contrat MCP ne doit pas écrire sur stdout.');
    });
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(boundaries.fetch);

    const { orchestratorToolContracts } = await import('../../../piecemaker/vendor/mcp/orchestrateur/contracts.mjs');
    const { threadToolContracts } = await import('../../../piecemaker/vendor/mcp/fil/contracts.mjs');

    for (const boundary of Object.values(boundaries)) expect(boundary).not.toHaveBeenCalled();
    expect(stdoutWrite).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    const postMessageFields = orchestratorToolContracts.post_message[1] as { text: { parse(value: string): string } };
    const decisionFields = orchestratorToolContracts.ask_decision[1] as {
      options: { parse(value: unknown[]): unknown[] };
    };
    const replyFields = threadToolContracts.reply[1] as { text: { parse(value: string): string } };
    const messageFields = threadToolContracts.message_orchestrator[1] as { text: { parse(value: string): string } };
    expect(postMessageFields.text.parse('Message exemple')).toBe('Message exemple');
    expect(decisionFields.options.parse([
      { label: 'Option A', consequence: 'Conséquence A' },
      { label: 'Option B', consequence: 'Conséquence B' },
    ])).toHaveLength(2);
    expect(replyFields.text.parse('Réponse exemple')).toBe('Réponse exemple');
    expect(messageFields.text.parse('Message exemple')).toBe('Message exemple');
  });
});
