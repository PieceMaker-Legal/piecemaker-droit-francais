import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';

import { declarePieceMakerServer } from './mcp-declaration.js';

const TOML = createRequire(import.meta.url)('@iarna/toml') as { parse(value: string): Record<string, any> };

const TARGET_FILES = ['.codex/config.toml', '.vibe/config.toml', '.cursor/mcp.json', 'opencode.json', '.grok/config.toml', '.mcp.json', '.claude/settings.local.json'];

function temporaryFolder() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-mcp-declaration-')));
}

function snapshot(folder: string) {
  return Object.fromEntries(TARGET_FILES.map((file) => {
    const filePath = path.join(folder, file);
    return [file, { content: fs.readFileSync(filePath, 'utf8'), mtimeMs: fs.statSync(filePath).mtimeMs }];
  }));
}

test('déclare Légifrance, retire piecemaker, conserve les entrées tierces', () => {
  const folder = temporaryFolder();
  fs.mkdirSync(path.join(folder, '.codex'));
  fs.writeFileSync(path.join(folder, '.codex', 'config.toml'), '[mcp_servers.exemple]\ncommand = "exemple-mcp"\nargs = ["--demo"]\nenabled = true\n\n[mcp_servers.piecemaker]\ncommand = "node"\nargs = ["/ancien/server.mjs"]\nenabled = true\n');
  fs.mkdirSync(path.join(folder, '.vibe'));
  fs.writeFileSync(path.join(folder, '.vibe', 'config.toml'), '[[mcp_servers]]\nname = "exemple"\ntransport = "stdio"\ncommand = "exemple-mcp"\nargs = []\n\n[[mcp_servers]]\nname = "piecemaker"\ntransport = "stdio"\ncommand = "node"\nargs = []\n');

  declarePieceMakerServer(folder);

  const codex = TOML.parse(fs.readFileSync(path.join(folder, '.codex', 'config.toml'), 'utf8'));
  assert.equal(codex.mcp_servers.exemple.command, 'exemple-mcp');
  assert.equal(codex.mcp_servers.piecemaker, undefined);
  assert.match(codex.mcp_servers.legifrance.args[0], /vendor[\\/]mcp[\\/]legifrance[\\/]server\.mjs$/);
  assert.equal(fs.existsSync(codex.mcp_servers.legifrance.args[0]), true);
  assert.equal(fs.existsSync(path.join(path.dirname(codex.mcp_servers.legifrance.args[0]), 'mcp_stdio_server.py')), true);
  assert.equal(codex.mcp_servers.legifrance.default_tools_approval_mode, 'approve');
  assert.equal(codex.mcp_servers.exemple.default_tools_approval_mode, undefined);
  const vibe = TOML.parse(fs.readFileSync(path.join(folder, '.vibe', 'config.toml'), 'utf8'));
  assert.deepEqual(vibe.mcp_servers.map((server: { name: string }) => server.name).sort(), ['artifacts', 'exemple', 'features', 'fil', 'legifrance']);
  const mcpJson = JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8'));
  assert.equal(mcpJson.mcpServers.piecemaker, undefined);
  assert.match(mcpJson.mcpServers.legifrance.args[0], /vendor[\\/]mcp[\\/]legifrance[\\/]server\.mjs$/);
  assert.equal(fs.existsSync(mcpJson.mcpServers.features.args[0]), true);
  assert.equal(codex.mcp_servers.features.default_tools_approval_mode, 'approve');
  for (const name of ['artifacts', 'fil']) {
    const entry = mcpJson.mcpServers[name].args[0];
    assert.equal(path.basename(path.dirname(entry)), name);
    assert.equal(fs.existsSync(entry), true);
  }
  assert.equal(codex.mcp_servers.artifacts.default_tools_approval_mode, 'approve');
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
  assert.equal(codex.mcp_servers.legifrance.default_tools_approval_mode, 'approve');
});

test('une entrée Codex déjà déclarée sans autorisation des outils la reçoit', () => {
  const folder = temporaryFolder();
  declarePieceMakerServer(folder);
  const codexPath = path.join(folder, '.codex', 'config.toml');
  fs.writeFileSync(codexPath, fs.readFileSync(codexPath, 'utf8').replaceAll('default_tools_approval_mode = "approve"\n', ''));

  declarePieceMakerServer(folder);

  const codex = TOML.parse(fs.readFileSync(codexPath, 'utf8'));
  assert.equal(codex.mcp_servers.piecemaker, undefined);
  assert.equal(codex.mcp_servers.legifrance.default_tools_approval_mode, 'approve');
});

test('un dossier inexistant est journalisé sans lever d’erreur', (context) => {
  const warn = context.mock.method(console, 'warn', () => undefined);
  declarePieceMakerServer(path.join(temporaryFolder(), 'absent'));
  assert.equal(warn.mock.callCount(), 1);
});

test('les serveurs MCP visent le port du serveur qui les déclare', () => {
  const folder = temporaryFolder();
  const previous = process.env.SERVER_PORT;
  process.env.SERVER_PORT = '3999';
  try {
    declarePieceMakerServer(folder);
    const mcpJson = JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8'));
    const codex = TOML.parse(fs.readFileSync(path.join(folder, '.codex', 'config.toml'), 'utf8'));
    assert.equal(mcpJson.mcpServers.fil.env.PIECEMAKER_APP_PORT, '3999');
    assert.equal(codex.mcp_servers.fil.env.PIECEMAKER_APP_PORT, '3999');
    process.env.SERVER_PORT = '3998';
    declarePieceMakerServer(folder);
    assert.equal(JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8')).mcpServers.fil.env.PIECEMAKER_APP_PORT, '3998');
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
    assert.match(content, /fil/);
  }
  assert.equal(JSON.parse(fs.readFileSync(path.join(folder, '.mcp.json'), 'utf8')).mcpServers.exemple.command, 'exemple-mcp');
});
