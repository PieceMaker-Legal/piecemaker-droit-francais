import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import { UNIFIED_SERVER_NAME } from '@/modules/piecemaker-mcp/index.js';
import { findApplicationRoot, getModuleDirectory } from '@/shared/utils.js';

import { opencodeConfigPath } from './library/connector-installation.js';

const require = createRequire(import.meta.url);
const TOML = require('@iarna/toml') as {
  parse(value: string): Record<string, unknown>;
  stringify(value: Record<string, unknown>): string;
};

const WORKSPACE_PROFILE = 'fil';
const MANAGED_SERVERS = ['legifrance', 'features', 'artifacts', 'fil'] as const;
const CODEX_TOOLS_APPROVAL = 'approve';

type UnifiedDeclaration = ReturnType<typeof unifiedMcpServerDeclaration>;

export function unifiedMcpServerDeclaration(mode: 'native' | 'compact') {
  const applicationRoot = findApplicationRoot(getModuleDirectory(import.meta.url));
  const port = process.env.SERVER_PORT || process.env.PORT || '';
  return {
    transport: 'stdio' as const,
    command: 'node',
    args: [
      path.join(applicationRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'unified', 'server.mjs'),
      '--profile', WORKSPACE_PROFILE,
      '--mode', mode,
    ],
    ...(port ? { env: { PIECEMAKER_APP_PORT: port } } : {}),
  };
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function claudeServer(config: UnifiedDeclaration) {
  return { type: 'stdio', command: config.command, args: config.args, ...(config.env ? { env: config.env } : {}) };
}

function codexServer(config: UnifiedDeclaration) {
  return { command: config.command, args: config.args, enabled: true, ...(config.env ? { env: config.env } : {}), default_tools_approval_mode: CODEX_TOOLS_APPROVAL };
}

function cursorServer(config: UnifiedDeclaration) {
  return { command: config.command, args: config.args, ...(config.env ? { env: config.env } : {}) };
}

function opencodeServer(config: UnifiedDeclaration) {
  return { type: 'local', command: [config.command, ...config.args], enabled: true, ...(config.env ? { environment: config.env } : {}) };
}

function grokServer(config: UnifiedDeclaration) {
  return { command: config.command, args: config.args, enabled: true, ...(config.env ? { env: config.env } : {}) };
}

function vibeServer(config: UnifiedDeclaration) {
  return { name: UNIFIED_SERVER_NAME, transport: 'stdio', command: config.command, args: config.args, ...(config.env ? { env: config.env } : {}) };
}

function blocked(filePath: string): null {
  console.warn(`[piecemaker] configuration ${filePath} non migrée vers ${UNIFIED_SERVER_NAME} : contenu invalide.`);
  return null;
}

function readJsonDocument(filePath: string): Record<string, unknown> | null {
  if (!fs.existsSync(filePath)) return {};
  try {
    const value: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : blocked(filePath);
  } catch {
    return blocked(filePath);
  }
}

function readTomlDocument(filePath: string): Record<string, unknown> | null {
  if (!fs.existsSync(filePath)) return {};
  try {
    const value: unknown = TOML.parse(fs.readFileSync(filePath, 'utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : blocked(filePath);
  } catch {
    return blocked(filePath);
  }
}

function replaceFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const temporary = `${filePath}.${UNIFIED_SERVER_NAME}`;
  fs.writeFileSync(temporary, content, { mode: 0o600 });
  fs.renameSync(temporary, filePath);
}

function replaceIfChanged(filePath: string, content: string): void {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) return;
  replaceFile(filePath, content);
}

function updateJsonServers(filePath: string, key: string, entry: Record<string, unknown> | null): void {
  const document = readJsonDocument(filePath);
  if (!document) return;
  const existing = document[key];
  if (existing !== undefined && (typeof existing !== 'object' || existing === null || Array.isArray(existing))) {
    blocked(filePath);
    return;
  }
  const servers = { ...record(existing) };
  for (const name of MANAGED_SERVERS) delete servers[name];
  if (entry) servers[UNIFIED_SERVER_NAME] = entry;
  else delete servers[UNIFIED_SERVER_NAME];
  document[key] = servers;
  replaceIfChanged(filePath, `${JSON.stringify(document, null, 2)}\n`);
}

function updateTomlServers(filePath: string, entry: Record<string, unknown> | null): void {
  const document = readTomlDocument(filePath);
  if (!document) return;
  const existing = document.mcp_servers;
  if (existing !== undefined && (typeof existing !== 'object' || existing === null || Array.isArray(existing))) {
    blocked(filePath);
    return;
  }
  const servers = { ...record(existing) };
  for (const name of MANAGED_SERVERS) delete servers[name];
  if (entry) servers[UNIFIED_SERVER_NAME] = entry;
  else delete servers[UNIFIED_SERVER_NAME];
  document.mcp_servers = servers;
  replaceIfChanged(filePath, TOML.stringify(document));
}

function updateVibeServers(filePath: string, entry: Record<string, unknown> | null): void {
  const document = readTomlDocument(filePath);
  if (!document) return;
  const existing = document.mcp_servers;
  if (existing !== undefined && !Array.isArray(existing)) {
    blocked(filePath);
    return;
  }
  const managed = new Set<string>([UNIFIED_SERVER_NAME, ...MANAGED_SERVERS]);
  const servers = (Array.isArray(existing) ? existing : []).filter((server) => !managed.has(String(record(server).name)));
  const next = entry ? [...servers, entry] : servers;
  document.mcp_servers = next;
  replaceIfChanged(filePath, TOML.stringify(document));
}

function updateClaudeSettings(workspace: string): void {
  const filePath = path.join(workspace, '.claude', 'settings.local.json');
  const document = readJsonDocument(filePath);
  if (!document) return;
  const existing = document.disabledMcpServers;
  if (existing !== undefined && !Array.isArray(existing)) {
    blocked(filePath);
    return;
  }
  const disabled = (Array.isArray(existing) ? existing : []).filter((name) => name !== UNIFIED_SERVER_NAME);
  document.disabledMcpServers = disabled;
  replaceIfChanged(filePath, `${JSON.stringify(document, null, 2)}\n`);
}

export function declareUnifiedMcpServer(workspace: string): void {
  fs.realpathSync(workspace);
  const native = unifiedMcpServerDeclaration('native');
  const compact = unifiedMcpServerDeclaration('compact');
  updateJsonServers(path.join(workspace, '.mcp.json'), 'mcpServers', claudeServer(native));
  updateTomlServers(path.join(workspace, '.codex', 'config.toml'), codexServer(native));
  updateJsonServers(path.join(workspace, '.cursor', 'mcp.json'), 'mcpServers', cursorServer(native));
  updateJsonServers(opencodeConfigPath(workspace), 'mcp', opencodeServer(native));
  updateTomlServers(path.join(workspace, '.grok', 'config.toml'), grokServer(compact));
  updateVibeServers(path.join(workspace, '.vibe', 'config.toml'), vibeServer(compact));
  updateClaudeSettings(workspace);
}

export function removeUnifiedMcpServer(workspace: string): void {
  fs.realpathSync(workspace);
  updateJsonServers(path.join(workspace, '.mcp.json'), 'mcpServers', null);
  updateTomlServers(path.join(workspace, '.codex', 'config.toml'), null);
  updateJsonServers(path.join(workspace, '.cursor', 'mcp.json'), 'mcpServers', null);
  updateJsonServers(opencodeConfigPath(workspace), 'mcp', null);
  updateTomlServers(path.join(workspace, '.grok', 'config.toml'), null);
  updateVibeServers(path.join(workspace, '.vibe', 'config.toml'), null);
  updateClaudeSettings(workspace);
}
