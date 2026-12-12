import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';

import { declarePieceMakerServer, rollbackUnifiedMcpServer } from './mcp-declaration.js';

const TOML = createRequire(import.meta.url)('@iarna/toml') as { parse(value: string): Record<string, any> };

const TARGET_FILES = ['.codex/config.toml', '.vibe/config.toml', '.cursor/mcp.json', 'opencode.json', '.grok/config.toml', '.mcp.json', '.claude/settings.local.json'];
const MANAGED_SERVERS = ['legifrance', 'features', 'artifacts', 'fil'];

function temporaryFolder() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-mcp-declaration-')));
}

function snapshot(folder: string) {
  return Object.fromEntries(TARGET_FILES.map((file) => {
    const filePath = path.join(folder, file);
    return [file, { content: fs.readFileSync(filePath, 'utf8'), mtimeMs: fs.statSync(filePath).mtimeMs }];
  }));
}

function assertOnlyPiecebridge(servers: Record<string, any>, mode: 'native' | 'compact' = 'native') {
  assert.equal(servers.piecebridge.command, 'node');
  assert.match(servers.piecebridge.args[0], /vendor[\\/]mcp[\\/]unified[\\/]server\.mjs$/);
  assert.equal(fs.existsSync(servers.piecebridge.args[0]), true);
  assert.deepEqual(servers.piecebridge.args.slice(-4), ['--profile', 'fil', '--mode', mode]);
  for (const name of MANAGED_SERVERS) assert.equal(servers[name], undefined);
}

test('déclare piecebridge, retire piecemaker, conserve les entrées tierces', () => {
  const folder = temporaryFolder();
  fs.mkdirSync(path.join(folder, '.codex'));
  fs.writeFileSync(path.join(folder, '.codex', 'config.toml'), '[mcp_servers.exemple]\ncommand = "exemple-mcp"\nargs = ["--demo"]\nenabled = true\n\n[mcp_servers.piecemaker]\ncommand = "node"\nargs = ["/ancien/server.mjs"]\nenabled = true\n');
  fs.mkdirSync(path.join(folder, '.vibe'));
  fs.writeFileSync(path.join(folder, '.vibe', 'config.toml'), '[[mcp_servers]]\nname = "exemple"\ntransport = "stdio"\ncommand = "exemple-mcp"\nargs = []\n\n[[mcp_servers]]\nname = "piecemaker"\ntransport = "stdio"\ncommand = "node"\nargs = []\n');

  declarePieceMakerServer(folder);

  const codex = TOML.parse(fs.readFileSync(path.join(folder, '.codex', 'config.toml'), 'utf8'));
  assert.equal(codex.mcp_servers.exemple.command, 'exemple-mcp');
  assert.equal(codex.mcp_servers.piecemaker, undefined);
  assertOnlyPiecebridge(codex.mcp_servers);
  assert.equal(codex.mcp_servers.piecebridge.default_tools_approval_mode, 'approve');
  assert.equal(codex.mcp_servers.exemple.default_tools_approval_mode, undefined);
  const vibe = TOML.parse(fs.readFileSync(path.join(folder, '.vibe', 'config.toml'), 'utf8'));
  assert.deepEqual(vibe.mcp_servers.map((server: { name: string }) => server.name).sort(), ['exemple', 'piecebridge']);
  assert.equal(vibe.mcp_servers.find((server: { name: string }) => server.name === 'piecebridge').transport, 'stdio');
  assert.deepEqual(vibe.mcp_servers.find((server: { name: string }) => server.name === 'piecebridge').args.slice(-4), ['--profile', 'fil', '--mode', 'compact']);
  const mcpJson = JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8'));
  assert.equal(mcpJson.mcpServers.piecemaker, undefined);
  assertOnlyPiecebridge(mcpJson.mcpServers);
  assert.equal(mcpJson.mcpServers.piecebridge.type, 'stdio');
  const cursor = JSON.parse(fs.readFileSync(path.join(folder, '.cursor', 'mcp.json'), 'utf8'));
  assertOnlyPiecebridge(cursor.mcpServers);
  const grok = TOML.parse(fs.readFileSync(path.join(folder, '.grok', 'config.toml'), 'utf8'));
  assertOnlyPiecebridge(grok.mcp_servers, 'compact');
  const opencode = JSON.parse(fs.readFileSync(path.join(folder, 'opencode.json'), 'utf8'));
  assert.equal(opencode.mcp.piecebridge.type, 'local');
  assert.ok(opencode.mcp.piecebridge.command.includes('--mode'));
  assert.equal(opencode.mcp.piecebridge.command.at(-1), 'native');
  for (const name of MANAGED_SERVERS) assert.equal(opencode.mcp[name], undefined);
  const settings = JSON.parse(fs.readFileSync(path.join(folder, '.claude', 'settings.local.json'), 'utf8'));
  assert.deepEqual(settings.disabledMcpServers.filter((name: string) => name === 'piecebridge'), []);
});

test('un second passage ne réécrit aucun fichier', () => {
  const folder = temporaryFolder();
  declarePieceMakerServer(folder);
  const old = new Date('2020-01-01T00:00:00Z');
  for (const file of TARGET_FILES) fs.utimesSync(path.join(folder, file), old, old);
  const before = snapshot(folder);

  declarePieceMakerServer(folder);

  assert.deepEqual(snapshot(folder), before);
});

test('une entrée piecemaker est retirée', () => {
  const folder = temporaryFolder();
  fs.mkdirSync(path.join(folder, '.codex'));
  fs.writeFileSync(path.join(folder, '.codex', 'config.toml'), '[mcp_servers.piecemaker]\ncommand = "node"\nargs = ["/ancien/server.mjs"]\nenabled = true\n');

  declarePieceMakerServer(folder);

  const codex = TOML.parse(fs.readFileSync(path.join(folder, '.codex', 'config.toml'), 'utf8'));
  assert.equal(codex.mcp_servers.piecemaker, undefined);
  assert.equal(codex.mcp_servers.piecebridge.default_tools_approval_mode, 'approve');
});

test('une entrée Codex déjà déclarée sans autorisation des outils la reçoit', () => {
  const folder = temporaryFolder();
  declarePieceMakerServer(folder);
  const codexPath = path.join(folder, '.codex', 'config.toml');
  fs.writeFileSync(codexPath, fs.readFileSync(codexPath, 'utf8').replaceAll('default_tools_approval_mode = "approve"\n', ''));

  declarePieceMakerServer(folder);

  const codex = TOML.parse(fs.readFileSync(codexPath, 'utf8'));
  assert.equal(codex.mcp_servers.piecemaker, undefined);
  assert.equal(codex.mcp_servers.piecebridge.default_tools_approval_mode, 'approve');
});

test('un dossier inexistant est journalisé sans lever d’erreur', (context) => {
  const warn = context.mock.method(console, 'warn', () => undefined);
  declarePieceMakerServer(path.join(temporaryFolder(), 'absent'));
  assert.equal(warn.mock.callCount(), 1);
  context.mock.reset();
});

test('les serveurs MCP visent le port du serveur qui les déclare', () => {
  const folder = temporaryFolder();
  const previous = process.env.SERVER_PORT;
  process.env.SERVER_PORT = '3999';
  try {
    declarePieceMakerServer(folder);
    const mcpJson = JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8'));
    const codex = TOML.parse(fs.readFileSync(path.join(folder, '.codex', 'config.toml'), 'utf8'));
    assert.equal(mcpJson.mcpServers.piecebridge.env.PIECEMAKER_APP_PORT, '3999');
    assert.equal(codex.mcp_servers.piecebridge.env.PIECEMAKER_APP_PORT, '3999');
    process.env.SERVER_PORT = '3998';
    declarePieceMakerServer(folder);
    assert.equal(JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8')).mcpServers.piecebridge.env.PIECEMAKER_APP_PORT, '3998');
  } finally {
    if (previous === undefined) delete process.env.SERVER_PORT;
    else process.env.SERVER_PORT = previous;
  }
});

test('retire les anciennes déclarations du MCP orchestrateur du dossier', (context) => {
  const folder = temporaryFolder();
  context.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const files = {
    '.mcp.json': JSON.stringify({ mcpServers: { orchestrateur: {}, exemple: { command: 'exemple-mcp' } } }),
    '.cursor/mcp.json': JSON.stringify({ mcpServers: { orchestrateur: {} } }),
    'opencode.json': JSON.stringify({ mcp: { orchestrateur: {} } }),
    '.codex/config.toml': '[mcp_servers.orchestrateur]\ncommand = "node"\n',
    '.grok/config.toml': '[mcp_servers.orchestrateur]\ncommand = "node"\n',
    '.vibe/config.toml': '[[mcp_servers]]\nname = "orchestrateur"\ncommand = "node"\n',
  };
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(folder, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }

  declarePieceMakerServer(folder);

  for (const file of Object.keys(files)) {
    const content = fs.readFileSync(path.join(folder, file), 'utf8');
    assert.doesNotMatch(content, /"orchestrateur"|\[mcp_servers\.orchestrateur\]/);
    assert.match(content, /piecebridge/);
  }
  assert.equal(JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8')).mcpServers.exemple.command, 'exemple-mcp');
});

test('le retour arrière retire piecebridge puis restaure uniquement les déclarations gérées', () => {
  const folder = temporaryFolder();
  fs.mkdirSync(path.join(folder, '.codex'));
  fs.writeFileSync(path.join(folder, '.codex', 'config.toml'), '[mcp_servers.exemple]\ncommand = "exemple-mcp"\nargs = ["--demo"]\nenabled = true\n');
  fs.mkdirSync(path.join(folder, '.vibe'));
  fs.writeFileSync(path.join(folder, '.vibe', 'config.toml'), '[[mcp_servers]]\nname = "exemple"\ntransport = "stdio"\ncommand = "exemple-mcp"\nargs = []\n');
  declarePieceMakerServer(folder);

  rollbackUnifiedMcpServer(folder);

  const codex = TOML.parse(fs.readFileSync(path.join(folder, '.codex', 'config.toml'), 'utf8'));
  assert.equal(codex.mcp_servers.piecebridge, undefined);
  assert.equal(codex.mcp_servers.exemple.command, 'exemple-mcp');
  for (const name of MANAGED_SERVERS) {
    assert.match(codex.mcp_servers[name].args[0], new RegExp(`vendor[\\\\/]mcp[\\\\/]${name}[\\\\/]server\\.mjs$`));
    assert.equal(fs.existsSync(codex.mcp_servers[name].args[0]), true);
  }
  assert.equal(codex.mcp_servers.legifrance.default_tools_approval_mode, 'approve');
  const vibe = TOML.parse(fs.readFileSync(path.join(folder, '.vibe', 'config.toml'), 'utf8'));
  assert.deepEqual(vibe.mcp_servers.map((server: { name: string }) => server.name).sort(), ['artifacts', 'exemple', 'features', 'fil', 'legifrance']);
  const mcpJson = JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8'));
  assert.equal(mcpJson.mcpServers.piecebridge, undefined);
  for (const name of MANAGED_SERVERS) assert.ok(mcpJson.mcpServers[name]);
});
