import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../../..', import.meta.url));
const launcher = path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'unified', 'server.mjs');
const moduleDirectory = path.join(repoRoot, 'server', 'modules', 'piecemaker-mcp');

type StdioSession = {
  request(method: string, params: unknown): Promise<Record<string, unknown>>;
  notify(method: string): void;
  stderr(): string;
  stdoutLines(): readonly string[];
  stop(): Promise<{ code: number | null; signal: string | null }>;
};

const directories: string[] = [];
const running: { kill(): void }[] = [];

afterEach(() => {
  for (const processHandle of running.splice(0)) processHandle.kill();
  for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

function temporaryDirectory(prefix: string): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  directories.push(directory);
  return directory;
}

function killGroup(pid: number | undefined): void {
  if (!pid) return;
  try {
    process.kill(-pid, 'SIGTERM');
  } catch {}
}

function startStdioServer(launcherPath: string, args: readonly string[], env: Record<string, string>, timeoutMs: number): StdioSession {
  const child = spawn(process.execPath, [launcherPath, ...args], {
    cwd: temporaryDirectory('piecebridge-lancement-'),
    env: { ...process.env, ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: true,
  });
  running.push({ kill: () => killGroup(child.pid) });
  const pending = new Map<number, { resolve: (value: Record<string, unknown>) => void; reject: (error: Error) => void }>();
  const lines: string[] = [];
  let stderrText = '';
  const exit = new Promise<{ code: number | null; signal: string | null }>((resolve) => {
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });
  const timeout = setTimeout(() => killGroup(child.pid), timeoutMs);
  child.once('exit', () => clearTimeout(timeout));
  child.stdout.setEncoding('utf8');
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    lines.push(line);
    let message: Record<string, unknown>;
    try {
      message = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }
    if (typeof message.id === 'number' && pending.has(message.id)) {
      const waiter = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) waiter?.reject(new Error(String((message.error as { message?: unknown }).message ?? 'Erreur JSON-RPC.')));
      else waiter?.resolve((message.result ?? {}) as Record<string, unknown>);
    }
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk: string) => {
    stderrText += chunk;
  });
  let nextId = 0;
  const write = (payload: Record<string, unknown>) => {
    child.stdin.write(`${JSON.stringify(payload)}\n`);
  };
  return {
    request(method, params) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        write({ jsonrpc: '2.0', id, method, params });
      });
    },
    notify(method) {
      write({ jsonrpc: '2.0', method });
    },
    stderr: () => stderrText,
    stdoutLines: () => lines,
    async stop() {
      child.stdin.end();
      const guard = setTimeout(() => killGroup(child.pid), 20_000);
      try {
        return await exit;
      } finally {
        clearTimeout(guard);
      }
    },
  };
}

async function initialize(session: StdioSession): Promise<void> {
  const result = await session.request('initialize', {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'client-fictif', version: '0.1.0' },
  });
  expect(result.serverInfo).toMatchObject({ name: 'piecebridge' });
  session.notify('notifications/initialized');
}

async function listToolNames(session: StdioSession): Promise<string[]> {
  const listed = await session.request('tools/list', {}) as { tools: { name: string }[] };
  return listed.tools.map((tool) => tool.name);
}

async function callTool(session: StdioSession, name: string, args: Record<string, unknown>): Promise<string> {
  const result = await session.request('tools/call', { name, arguments: args }) as { content?: { text?: string }[] };
  const text = result.content?.[0]?.text;
  expect(typeof text).toBe('string');
  return String(text);
}

function expectOnlyMcpOnStdout(session: StdioSession): void {
  expect(session.stdoutLines().length).toBeGreaterThan(0);
  for (const line of session.stdoutLines()) {
    expect(() => JSON.parse(line)).not.toThrow();
  }
}

describe('lanceur piecebridge', () => {
  it('lance le serveur depuis les sources : mode compact, profil dossier par défaut, stdout réservé à MCP', { timeout: 120_000 }, async () => {
    const session = startStdioServer(launcher, [], { PIECEBRIDGE_MODE: 'compact' }, 90_000);
    await initialize(session);
    expect((await listToolNames(session)).sort()).toEqual(['consulter_article', 'consulter_decision', 'pm_act', 'pm_describe', 'pm_read', 'pm_search', 'volets_ouverts']);
    const described = JSON.parse(await callTool(session, 'pm_describe', { operations: ['legal.consulter_article'] })) as { operations: Record<string, unknown>[] };
    expect(described.operations[0]).toMatchObject({ operation: 'legal.consulter_article', disponible: true });
    expect(session.stderr()).toContain('mode compact');
    expect(session.stderr()).toContain('profil dossier');
    expectOnlyMcpOnStdout(session);
    const exit = await session.stop();
    expect(exit.code).toBe(0);
  });

  it('laisse le profil au lancement seul : l’argument prime sur l’environnement, mode natif sans méta-outil', { timeout: 120_000 }, async () => {
    const session = startStdioServer(launcher, ['--profile', 'fil'], { PIECEBRIDGE_PROFILE: 'coordinateur' }, 90_000);
    await initialize(session);
    const names = await listToolNames(session);
    expect(names).toContain('thread.reply');
    expect(names).toContain('legal.consulter_decision');
    expect(names.some((name) => name.startsWith('project.'))).toBe(false);
    expect(names.some((name) => name.startsWith('pm_'))).toBe(false);
    expect(session.stderr()).toContain('mode native');
    expect(session.stderr()).toContain('profil fil');
    expectOnlyMcpOnStdout(session);
    const exit = await session.stop();
    expect(exit.code).toBe(0);
  });

  it('lance le serveur compilé dans un répertoire temporaire, sans tsx ni build global', { timeout: 300_000 }, async () => {
    const root = temporaryDirectory('piecebridge-compile-');
    const outDir = path.join(root, 'dist-server');
    const moduleFiles = fs.readdirSync(moduleDirectory)
      .filter((file) => file.endsWith('.ts'))
      .map((file) => path.join(moduleDirectory, file));
    expect(moduleFiles.length).toBeGreaterThan(0);
    const compile = spawnSync(process.execPath, [
      path.join(repoRoot, 'node_modules', '.bin', 'tsc'),
      '--target', 'ES2022',
      '--module', 'NodeNext',
      '--moduleResolution', 'NodeNext',
      '--strict',
      '--skipLibCheck',
      '--esModuleInterop',
      '--allowJs',
      '--resolveJsonModule',
      '--types', 'node',
      '--outDir', outDir,
      '--rootDir', repoRoot,
      ...moduleFiles,
    ], { cwd: repoRoot, encoding: 'utf8', timeout: 240_000, maxBuffer: 16 * 1024 * 1024 });
    expect(compile.status, `${compile.stdout}\n${compile.stderr}`).toBe(0);
    expect(fs.existsSync(path.join(outDir, 'server', 'modules', 'piecemaker-mcp', 'server.js'))).toBe(true);

    const compiledLauncher = path.join(root, 'server', 'piecemaker', 'vendor', 'mcp', 'unified', 'server.mjs');
    fs.mkdirSync(path.dirname(compiledLauncher), { recursive: true });
    fs.copyFileSync(launcher, compiledLauncher);
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'), 'dir');

    const session = startStdioServer(compiledLauncher, [], { PIECEBRIDGE_MODE: 'compact' }, 60_000);
    await initialize(session);
    expect((await listToolNames(session)).sort()).toEqual(['consulter_article', 'consulter_decision', 'pm_act', 'pm_describe', 'pm_read', 'pm_search', 'volets_ouverts']);
    const search = JSON.parse(await callTool(session, 'pm_search', { query: 'article' })) as { results: { id: string }[] };
    expect(search.results.some((result) => result.id === 'legal.consulter_article')).toBe(true);
    expect(session.stderr()).toContain('mode compact');
    expect(session.stderr()).not.toContain('tsx');
    expectOnlyMcpOnStdout(session);
    const exit = await session.stop();
    expect(exit.code).toBe(0);
  });
});
