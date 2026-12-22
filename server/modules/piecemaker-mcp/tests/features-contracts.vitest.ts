import { describe, expect, it, vi } from 'vitest';

const boundaries = vi.hoisted(() => {
  const blocked = () => {
    throw new Error('Un contrat Features ne doit pas produire d’effet de bord.');
  };
  return {
    openStore: vi.fn(blocked),
    openComments: vi.fn(blocked),
    fileRead: vi.fn(blocked),
    fileOpen: vi.fn(blocked),
    fileWrite: vi.fn(blocked),
    fileAppend: vi.fn(blocked),
    asyncFileRead: vi.fn(blocked),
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
    homeDirectory: vi.fn(blocked),
  };
});

vi.mock('../../../piecemaker/vendor/mcp/features/store.mjs', async importOriginal => {
  const actual = await importOriginal<typeof import('../../../piecemaker/vendor/mcp/features/store.mjs')>();
  return { ...actual, openStore: boundaries.openStore, openComments: boundaries.openComments };
});
vi.mock('node:fs', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs')>();
  const overrides = {
    readFileSync: boundaries.fileRead,
    readdirSync: boundaries.fileRead,
    statSync: boundaries.fileRead,
    openSync: boundaries.fileOpen,
    writeFileSync: boundaries.fileWrite,
    appendFileSync: boundaries.fileAppend,
  };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});
vi.mock('node:fs/promises', async importOriginal => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  const overrides = {
    readFile: boundaries.asyncFileRead,
    readdir: boundaries.asyncFileRead,
    stat: boundaries.asyncFileRead,
    open: boundaries.asyncFileOpen,
    writeFile: boundaries.asyncFileWrite,
  };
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
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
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
vi.mock('node:os', async importOriginal => {
  const actual = await importOriginal<typeof import('node:os')>();
  const overrides = { homedir: boundaries.homeDirectory };
  return { ...actual, ...overrides, default: { ...actual, ...overrides } };
});

describe('contrats Features', () => {
  it('s’importe sans effet métier et expose des schémas utilisables sans serveur', async () => {
    const stdoutWrite = vi.spyOn(process.stdout, 'write').mockImplementation(() => {
      throw new Error('Un contrat Features ne doit pas écrire sur stdout.');
    });
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(boundaries.fetch);
    const { featureToolContracts, INTENTS } = await import('../../../piecemaker/vendor/mcp/features/contracts.mjs');

    for (const boundary of Object.values(boundaries)) expect(boundary).not.toHaveBeenCalled();
    expect(stdoutWrite).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(featureToolContracts.Feature.inputSchema.intent.parse('review')).toBe('review');
    expect(() => featureToolContracts.Feature.inputSchema.intent.parse('invalid')).toThrow();
    expect(INTENTS.review).toBe('tabular_review');
    expect(featureToolContracts.FeatureData.inputSchema.collection.parse('notes/x/items')).toBe('notes/x/items');
    expect(() => featureToolContracts.FeatureData.inputSchema.collection.parse('case//okf')).toThrow();
    expect(featureToolContracts.FeatureComments.inputSchema.action.parse('reply')).toBe('reply');
  });
});
