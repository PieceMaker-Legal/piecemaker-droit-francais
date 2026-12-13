import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

import { afterEach, describe, expect, it, vi } from 'vitest';

const TOML = createRequire(import.meta.url)('@iarna/toml') as { parse(value: string): Record<string, any> };

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const { declarePieceMakerServer, rollbackUnifiedMcpServer } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/mcp-declaration.js')).href) as {
  declarePieceMakerServer(workspace: string): void;
  rollbackUnifiedMcpServer(workspace: string): void;
};
const { declareUnifiedMcpServer, removeUnifiedMcpServer, unifiedMcpServerDeclaration } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/unified-mcp-declaration.js')).href) as {
  declareUnifiedMcpServer(workspace: string): void;
  removeUnifiedMcpServer(workspace: string): void;
  unifiedMcpServerDeclaration(mode: 'native' | 'compact'): { command: string; args: string[]; env?: Record<string, string> };
};
const { installOrchestratorMcp, unifiedMcpSession } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/orchestrator-mcp.js')).href) as {
  installOrchestratorMcp(provider: { id: string; runtime: unknown }, unified?: unknown): void;
  unifiedMcpSession: symbol;
};
const { createUnifiedMcpRuntime } = await import(pathToFileURL(path.resolve(moduleDirectory, '../../../piecemaker/unified-mcp-runtime.js')).href) as {
  createUnifiedMcpRuntime(options: { authority: unknown; applicationRoot?: string }): unknown;
};

const TARGET_FILES = ['.mcp.json', '.codex/config.toml', '.cursor/mcp.json', 'opencode.json', '.grok/config.toml', '.vibe/config.toml', '.claude/settings.local.json'];
const MANAGED_SERVERS = ['legifrance', 'features', 'artifacts', 'fil'];
const RETIRED_SERVERS = ['piecemaker', 'orchestrateur'];

const workspaces: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  for (const workspace of workspaces.splice(0)) fs.rmSync(workspace, { recursive: true, force: true });
});

function workspace() {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-migration-')));
  workspaces.push(folder);
  return folder;
}

function write(folder: string, file: string, content: string) {
  const target = path.join(folder, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  return target;
}

function read(folder: string, file: string) {
  return fs.readFileSync(path.join(folder, file), 'utf8');
}

function snapshot(folder: string) {
  return Object.fromEntries(TARGET_FILES.map((file) => {
    const filePath = path.join(folder, file);
    return [file, { content: fs.readFileSync(filePath, 'utf8'), mtimeMs: fs.statSync(filePath).mtimeMs }];
  }));
}

function serverNames(value: unknown): string[] {
  return Object.keys(value && typeof value === 'object' ? value as Record<string, unknown> : {}).sort();
}

function historicalCodex() {
  return MANAGED_SERVERS.flatMap((name) => [`[mcp_servers.${name}]`, 'command = "node"', `args = ["/ancien/${name}/server.mjs"]`, 'enabled = true', ''].join('\n')).join('');
}

describe('migration des déclarations vers piecebridge', () => {
  it('migre les six formats avec le mode attendu, le profil fil, et conserve les tiers', () => {
    const folder = workspace();
    write(folder, '.mcp.json', JSON.stringify({ mcpServers: { exemple: { command: 'exemple-mcp' }, fil: { command: 'node' } } }));
    write(folder, '.codex/config.toml', `[mcp_servers.exemple]\ncommand = "exemple-mcp"\nargs = ["--demo"]\nenabled = true\ndefault_tools_approval_mode = "ask"\n\n${historicalCodex()}`);
    write(folder, '.cursor/mcp.json', JSON.stringify({ mcpServers: { exemple: { command: 'exemple-mcp' } } }));
    write(folder, 'opencode.json', JSON.stringify({ mcp: { exemple: { type: 'local', command: ['exemple-mcp'], enabled: true } } }));
    write(folder, '.grok/config.toml', '[mcp_servers.exemple]\ncommand = "exemple-mcp"\nenabled = true\n');
    write(folder, '.vibe/config.toml', '[[mcp_servers]]\nname = "exemple"\ntransport = "stdio"\ncommand = "exemple-mcp"\nargs = []\n');
    write(folder, '.claude/settings.local.json', JSON.stringify({ disabledMcpServers: ['exemple-serveur'] }));

    declareUnifiedMcpServer(folder);

    const claude = JSON.parse(read(folder, '.mcp.json'));
    expect(claude.mcpServers.exemple.command).toBe('exemple-mcp');
    expect(claude.mcpServers.piecebridge).toMatchObject({ type: 'stdio', command: 'node' });
    expect(claude.mcpServers.piecebridge.args.slice(-4)).toEqual(['--profile', 'fil', '--mode', 'native']);
    expect(fs.existsSync(claude.mcpServers.piecebridge.args[0])).toBe(true);
    expect(serverNames(claude.mcpServers)).toEqual(['exemple', 'piecebridge']);
    const codex = TOML.parse(read(folder, '.codex/config.toml'));
    expect(codex.mcp_servers.exemple.default_tools_approval_mode).toBe('ask');
    expect(codex.mcp_servers.piecebridge).toMatchObject({ command: 'node', enabled: true, default_tools_approval_mode: 'approve' });
    expect(codex.mcp_servers.piecebridge.args.slice(-2)).toEqual(['--mode', 'native']);
    expect(serverNames(codex.mcp_servers)).toEqual(['exemple', 'piecebridge']);
    const cursor = JSON.parse(read(folder, '.cursor/mcp.json'));
    expect(cursor.mcpServers.exemple.command).toBe('exemple-mcp');
    expect(cursor.mcpServers.piecebridge.args.slice(-2)).toEqual(['--mode', 'native']);
    expect(serverNames(cursor.mcpServers)).toEqual(['exemple', 'piecebridge']);
    const opencode = JSON.parse(read(folder, 'opencode.json'));
    expect(opencode.mcp.exemple).toEqual({ type: 'local', command: ['exemple-mcp'], enabled: true });
    expect(opencode.mcp.piecebridge.type).toBe('local');
    expect(opencode.mcp.piecebridge.command.slice(-4)).toEqual(['--profile', 'fil', '--mode', 'native']);
    expect(opencode.mcp.piecebridge.enabled).toBe(true);
    expect(serverNames(opencode.mcp)).toEqual(['exemple', 'piecebridge']);
    const grok = TOML.parse(read(folder, '.grok/config.toml'));
    expect(grok.mcp_servers.exemple.command).toBe('exemple-mcp');
    expect(grok.mcp_servers.piecebridge.args.slice(-2)).toEqual(['--mode', 'compact']);
    expect(serverNames(grok.mcp_servers)).toEqual(['exemple', 'piecebridge']);
    const vibe = TOML.parse(read(folder, '.vibe/config.toml'));
    expect(vibe.mcp_servers.map((server: { name: string }) => server.name).sort()).toEqual(['exemple', 'piecebridge']);
    expect(vibe.mcp_servers.find((server: { name: string }) => server.name === 'piecebridge').args.slice(-2)).toEqual(['--mode', 'compact']);
    const settings = JSON.parse(read(folder, '.claude/settings.local.json'));
    expect(settings.disabledMcpServers).toEqual(['exemple-serveur']);
  });

  it('ne laisse jamais piecebridge et les anciens serveurs actifs ensemble, et garde piecemaker retiré', () => {
    const folder = workspace();
    write(folder, '.mcp.json', JSON.stringify({ mcpServers: { piecebridge: { command: 'piecebridge-ancien' }, fil: { command: 'node' }, piecemaker: { command: 'node' } } }));
    write(folder, '.codex/config.toml', `${historicalCodex()}[mcp_servers.orchestrateur]\ncommand = "node"\n`);

    declarePieceMakerServer(folder);

    const claude = JSON.parse(read(folder, '.mcp.json'));
    expect(serverNames(claude.mcpServers)).toEqual(['piecebridge']);
    const codex = TOML.parse(read(folder, '.codex/config.toml'));
    expect(serverNames(codex.mcp_servers)).toEqual(['piecebridge']);
    const forbidden = [...MANAGED_SERVERS, ...RETIRED_SERVERS];
    const gone = (servers: unknown) => expect(forbidden.some((name) => serverNames(servers).includes(name))).toBe(false);
    gone(JSON.parse(read(folder, '.mcp.json')).mcpServers);
    gone(codex.mcp_servers);
    gone(JSON.parse(read(folder, '.cursor/mcp.json')).mcpServers);
    gone(JSON.parse(read(folder, 'opencode.json')).mcp);
    gone(TOML.parse(read(folder, '.grok/config.toml')).mcp_servers);
    const vibe = TOML.parse(read(folder, '.vibe/config.toml'));
    expect(vibe.mcp_servers.map((server: { name: string }) => server.name)).toEqual(['piecebridge']);
  });

  it('bloque la migration d’une configuration invalide sans l’écraser, et migre les autres fichiers', () => {
    const folder = workspace();
    const invalid = write(folder, '.cursor/mcp.json', '{ mcpServers invalide');
    const invalidContent = fs.readFileSync(invalid, 'utf8');
    write(folder, '.vibe/config.toml', 'mcp_servers = "pas un tableau"\n');
    const vibeContent = read(folder, '.vibe/config.toml');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    declareUnifiedMcpServer(folder);

    expect(fs.readFileSync(invalid, 'utf8')).toBe(invalidContent);
    expect(read(folder, '.vibe/config.toml')).toBe(vibeContent);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(JSON.parse(read(folder, '.mcp.json')).mcpServers.piecebridge).toBeTruthy();
    expect(TOML.parse(read(folder, '.grok/config.toml')).mcp_servers.piecebridge).toBeTruthy();

    declareUnifiedMcpServer(folder);
    expect(fs.readFileSync(invalid, 'utf8')).toBe(invalidContent);
    expect(read(folder, '.vibe/config.toml')).toBe(vibeContent);
    for (const name of fs.readdirSync(folder)) expect(name.endsWith('.piecebridge')).toBe(false);
    for (const directory of ['.codex', '.cursor', '.grok', '.vibe', '.claude']) {
      for (const name of fs.readdirSync(path.join(folder, directory))) expect(name.endsWith('.piecebridge')).toBe(false);
    }
  });

  it('deux passages successifs ne réécrivent aucun fichier', () => {
    const folder = workspace();
    declarePieceMakerServer(folder);
    const old = new Date('2020-01-01T00:00:00Z');
    for (const file of TARGET_FILES) fs.utimesSync(path.join(folder, file), old, old);
    const before = snapshot(folder);

    declarePieceMakerServer(folder);
    expect(snapshot(folder)).toEqual(before);

    declareUnifiedMcpServer(folder);
    expect(snapshot(folder)).toEqual(before);
  });

  it('retire d’abord piecebridge sans rien restaurer, puis restaure uniquement les déclarations gérées', () => {
    const folder = workspace();
    write(folder, '.mcp.json', JSON.stringify({ mcpServers: { exemple: { command: 'exemple-mcp' } } }));
    declarePieceMakerServer(folder);

    removeUnifiedMcpServer(folder);

    const claude = JSON.parse(read(folder, '.mcp.json'));
    expect(serverNames(claude.mcpServers)).toEqual(['exemple']);
    const codex = TOML.parse(read(folder, '.codex/config.toml'));
    expect(serverNames(codex.mcp_servers)).toEqual([]);
    const vibe = TOML.parse(read(folder, '.vibe/config.toml'));
    expect(vibe.mcp_servers.map((server: { name: string }) => server.name)).toEqual([]);

    rollbackUnifiedMcpServer(folder);

    const restoredClaude = JSON.parse(read(folder, '.mcp.json'));
    expect(restoredClaude.mcpServers.exemple.command).toBe('exemple-mcp');
    expect(restoredClaude.mcpServers.piecebridge).toBeUndefined();
    for (const name of MANAGED_SERVERS) expect(restoredClaude.mcpServers[name].command).toBe('node');
    for (const name of RETIRED_SERVERS) expect(restoredClaude.mcpServers[name]).toBeUndefined();
    const restoredCodex = TOML.parse(read(folder, '.codex/config.toml'));
    expect(serverNames(restoredCodex.mcp_servers)).toEqual([...MANAGED_SERVERS].sort());
    const restoredVibe = TOML.parse(read(folder, '.vibe/config.toml'));
    expect(restoredVibe.mcp_servers.map((server: { name: string }) => server.name).sort()).toEqual([...MANAGED_SERVERS].sort());
  });

  it('une session historique sans session unifiée ne reçoit ni piecebridge ni ancien serveur en cours de tour', async () => {
    const authority = {
      verifyUnifiedSessionRole: (root: string, sessionKey: string, profile: 'fil' | 'coordinateur') =>
        root === '/dossier-fictif' && sessionKey === 'cle-coordinateur-fictive' && profile === 'coordinateur'
          ? { ok: true as const }
          : { ok: false as const, reason: 'invalid_session_key' as const },
    };
    const unified = createUnifiedMcpRuntime({ authority, applicationRoot: '/racine-fictive' }) as {
      serverDeclaration(launch: Record<string, unknown>): { ok: boolean; message?: string; server?: { command: string; args: string[]; env: Record<string, string> } };
    };
    const fil = { command: 'node', args: ['fil.mjs'] };
    const catalogues: Array<Record<string, unknown>> = [];
    const context = {
      resolveProviderSessionId: () => null,
      resolveResumeModel: async () => undefined,
      getProviderModels: async () => ({ OPTIONS: [], DEFAULT: '' }),
      normalizeMessage: () => [],
      isProviderInstalled: async () => true,
      createQuery: ({ prompt, options }: { prompt: object; options: { mcpServers: Record<string, unknown> } }) => {
        catalogues.push(options.mcpServers);
        return Object.assign(prompt, { interrupt: async () => {} });
      },
    };
    const providerRuntime = {
      abort: () => false,
      async run(_command: string, options: Record<string, unknown>, _writer: unknown, runContext: { createQuery(payload: { prompt: object; options: { mcpServers: Record<string, unknown> } }): unknown }) {
        runContext.createQuery({ prompt: (async function* () {})(), options: { mcpServers: { fil } } });
      },
    };
    (installOrchestratorMcp as (provider: { id: string; runtime: unknown }, unified?: unknown) => void)({ id: 'claude', runtime: providerRuntime }, unified);

    const options = { libraryCodexOptions: { config: { mcp_servers: { fil } } } };
    const writer = { send() {} };
    await (providerRuntime.run as (command: string, options: Record<string, unknown>, writer: unknown, context: unknown) => Promise<void>)('Demande historique', options, writer, context);

    expect(catalogues).toEqual([{ fil }]);
    expect(catalogues[0].piecebridge).toBeUndefined();
    expect(catalogues[0].orchestrateur).toBeUndefined();

    await (providerRuntime.run as (command: string, options: Record<string, unknown>, writer: unknown, context: unknown) => Promise<void>)('Demande nouvelle session', { ...options, [unifiedMcpSession]: { caseRoot: '/dossier-fictif', profile: 'coordinateur', sessionKey: 'cle-coordinateur-fictive' } }, writer, context);

    expect(catalogues[1]).toMatchObject({ fil });
    expect((catalogues[1].piecebridge as { args: string[] }).args).toEqual(['/racine-fictive/server/piecemaker/vendor/mcp/unified/server.mjs', '--profile', 'coordinateur', '--mode', 'native']);
    expect(catalogues[1].orchestrateur).toBeUndefined();
  });

  it('la déclaration pointe vers le lanceur piecebridge existant avec le port du serveur', () => {
    const native = unifiedMcpServerDeclaration('native');
    expect(native.args[0]).toMatch(/vendor[/\\]mcp[/\\]unified[/\\]server\.mjs$/);
    expect(fs.existsSync(native.args[0])).toBe(true);
    expect(native.args.slice(1)).toEqual(['--profile', 'fil', '--mode', 'native']);
    const compact = unifiedMcpServerDeclaration('compact');
    expect(compact.args.slice(1)).toEqual(['--profile', 'fil', '--mode', 'compact']);
  });
});
