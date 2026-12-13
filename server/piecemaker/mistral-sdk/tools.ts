import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import type { Tool } from '@mistralai/mistralai/models/components';

import { providerSkillsService } from '@/modules/providers/index.js';
import { findApplicationRoot, getModuleDirectory } from '@/shared/utils.js';
import { canonicalHookFields, isFeatureRunIdentity, isLegalSearchIdentity, resolveCallIdentity, UNIFIED_SERVER_NAME } from '@/modules/piecemaker-mcp/index.js';
import type { CallIdentity, CallIdentityContext, UnifiedServer } from '@/modules/piecemaker-mcp/index.js';

import type { UnifiedMcpLaunch, UnifiedMcpRuntime } from '../unified-mcp-runtime.js';
import { readJson, readToml } from '../library/provider-connectors.js';
import { normalizeProviderConnector } from '../library/connector-installation.js';

export type MistralSessionContext = { chat?: string | null; turn?: string | null };

const REPLACED_UNIFIED_SERVERS = new Set(['piecemaker', 'orchestrateur', 'legifrance', 'features', 'artifacts', 'fil', UNIFIED_SERVER_NAME]);

export async function createMistralTools(cwd: string, disabledSkills: unknown, signal: AbortSignal, userHome = os.homedir(), unifiedLaunch: UnifiedMcpLaunch | null = null, agentType = '', sessionContext: MistralSessionContext = {}, unified?: UnifiedMcpRuntime) {
  const identityContext = (subagent?: string | null): CallIdentityContext => ({
    subagent: subagent ?? (agentType || null),
    chat: sessionContext.chat ?? null,
    turn: sessionContext.turn ?? null,
  });
  const clients: Client[] = [];
  const facades: UnifiedServer[] = [];
  const tools = new Map<string, { name: string; definition: Tool; readOnly: boolean; coordination?: true; execute(input: Record<string, unknown>, subagent?: string | null): Promise<string> }>();
  const failures: string[] = [];
  const applicationRoot = findApplicationRoot(getModuleDirectory(import.meta.url));
  const guardScripts = [
    'server/piecemaker/vendor/piecemaker-plugin/scripts/protect-originals.mjs',
    'server/piecemaker/vendor/piecemaker-plugin/scripts/guard-ontologie.mjs',
    'server/piecemaker/vendor/installer/assets/claude-hooks/piecemaker-guard-secrets.mjs',
  ].map(file => path.join(applicationRoot, file));
  const classifyScript = path.join(applicationRoot, 'server/piecemaker/vendor/piecemaker-plugin/scripts/classify-ai-documents.mjs');
  const legalSearchScript = path.join(applicationRoot, 'server/piecemaker/vendor/piecemaker-plugin/scripts/guard-legal-search.mjs');
  const HISTORICAL_SEARCH_TOOL = /^mcp__.*legifrance.*__Search_/;

  const run = (command: string, args: string[], input?: string, shell = false) => new Promise<string>((resolve, reject) => {
    const child = spawn(command, args, { cwd, env: { ...process.env }, shell, signal, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    let output = '';
    let error = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), 120000);
    child.stdout.on('data', chunk => { output += chunk.toString(); if (output.length > 2000000) child.kill('SIGTERM'); });
    child.stderr.on('data', chunk => { error = (error + chunk.toString()).slice(-20000); });
    child.on('error', reject);
    child.on('close', code => {
      clearTimeout(timer);
      if (code !== 0) reject(new Error(error || `Commande arrêtée (${code}).`));
      else resolve(output);
    });
    child.stdin.end(input);
  });

  const guard = async (toolName: string, input: Record<string, unknown>, subagent?: string | null) => {
    let guarded = input;
    for (const script of guardScripts) {
      const result = await run(process.execPath, [script], JSON.stringify({ tool_name: toolName, tool_input: guarded, cwd }));
      if (!result.trim()) continue;
      const decision = JSON.parse(result).hookSpecificOutput;
      if (decision?.permissionDecision === 'deny') throw new Error(decision.permissionDecisionReason || 'Accès refusé par la protection PieceMaker.');
      if (decision?.updatedInput) guarded = decision.updatedInput;
    }
    const identity = resolveCallIdentity(toolName, guarded, identityContext(subagent));
    if (identity && isLegalSearchIdentity(identity) && !HISTORICAL_SEARCH_TOOL.test(toolName)) {
      const activeAgent = subagent ?? (agentType || '');
      const result = await run(process.execPath, [legalSearchScript], JSON.stringify({
        tool_name: toolName,
        tool_input: guarded,
        cwd,
        ...(activeAgent ? { agent_type: activeAgent } : {}),
        ...canonicalHookFields(identity),
      }));
      if (result.trim()) {
        const decision = JSON.parse(result).hookSpecificOutput;
        if (decision?.permissionDecision === 'deny') throw new Error(decision.permissionDecisionReason || 'Recherche Légifrance réservée au sous-agent research-maker.');
      }
    }
    return guarded;
  };

  const featureScript = path.join(applicationRoot, 'server/piecemaker/vendor/piecemaker-plugin/scripts/herisson.mjs');
  const checked = async (toolName: string, input: Record<string, unknown>, done: string, identity?: CallIdentity) => {
    const result = await run(process.execPath, [featureScript], JSON.stringify({
      hook_event_name: 'PostToolUse',
      tool_name: toolName,
      tool_input: input,
      cwd,
      ...(identity ? canonicalHookFields(identity) : {}),
    })).catch(() => '');
    let context = '';
    try { context = result.trim() ? JSON.parse(result).hookSpecificOutput?.additionalContext ?? '' : ''; } catch { context = ''; }
    return context ? `${done}\n\n${context}` : done;
  };
  const turnEnd = async () => {
    const result = await run(process.execPath, [featureScript], JSON.stringify({ hook_event_name: 'Stop', cwd })).catch(() => '');
    try { return result.trim() ? String(JSON.parse(result).reason ?? '') : ''; } catch { return ''; }
  };
  const classify = (toolName: string, input: Record<string, unknown>) => run(process.execPath, [classifyScript], JSON.stringify({ hook_event_name: 'PostToolUse', tool_name: toolName, tool_input: input, tool_response: { success: true }, cwd })).catch(() => undefined);

  const add = (name: string, description: string, properties: Record<string, unknown>, required: string[], readOnly: boolean, execute: (input: Record<string, unknown>, subagent?: string | null) => Promise<string>) => {
    tools.set(name, { name, readOnly, execute, definition: { type: 'function', function: {
      name, description, parameters: { type: 'object', properties, required, additionalProperties: false },
    } } });
  };
  const text = (input: Record<string, unknown>, key: string) => {
    if (typeof input[key] !== 'string') throw new Error(`Paramètre requis : ${key}`);
    return input[key] as string;
  };
  const target = async (input: Record<string, unknown>) => {
    const file = path.resolve(cwd, text(input, 'file_path').replace(/^~(?=$|[/\\])/, userHome));
    const canonical = await fs.realpath(file).catch(() => file);
    const database = process.env.DATABASE_PATH;
    if ((database && canonical.startsWith(database)) || /(?:^|[\\/])(?:auth\.json|credentials\.json|auth\.db)(?:$|-)/i.test(canonical)) {
      throw new Error('Les identifiants de connexion ne sont pas accessibles à l’agent.');
    }
    return file;
  };
  const string = { type: 'string' };
  add('Read', 'Lire un fichier texte. Les pièces originales protégées et secrets sont refusés.', { file_path: string }, ['file_path'], true, async (input, subagent) => {
    const file = await target(input);
    await guard('Read', { file_path: file }, subagent);
    const info = await fs.stat(file);
    if (info.size > 1000000) throw new Error('Fichier trop volumineux : utilisez Bash pour une lecture ciblée.');
    return fs.readFile(file, 'utf8');
  });
  add('Write', 'Écrire un fichier texte complet.', { file_path: string, content: string }, ['file_path', 'content'], false, async (input, subagent) => {
    const file = await target(input);
    await guard('Read', { file_path: file }, subagent);
    await guard('Write', { ...input, file_path: file }, subagent);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, text(input, 'content'), 'utf8');
    return checked('Write', { file_path: file }, 'Fichier enregistré.');
  });
  add('Edit', 'Remplacer un texte présent une seule fois dans un fichier.', { file_path: string, old_string: string, new_string: string }, ['file_path', 'old_string', 'new_string'], false, async (input, subagent) => {
    const file = await target(input);
    await guard('Read', { file_path: file }, subagent);
    await guard('Edit', { ...input, file_path: file }, subagent);
    const content = await fs.readFile(file, 'utf8');
    const old = text(input, 'old_string');
    if (!old || content.split(old).length !== 2) throw new Error('Le texte à remplacer doit être présent une seule fois.');
    await fs.writeFile(file, content.replace(old, () => text(input, 'new_string')), 'utf8');
    return checked('Edit', { file_path: file }, 'Modification enregistrée.');
  });
  add('Bash', 'Exécuter une commande dans le dossier courant (shell Windows ou Unix selon le poste).', { command: string }, ['command'], false, async (input, subagent) => {
    const guarded = await guard('Bash', { command: text(input, 'command') }, subagent);
    const output = await run(text(guarded, 'command'), [], undefined, true);
    await classify('Bash', guarded);
    return checked('Bash', guarded, output);
  });

  const disabled = new Set(Array.isArray(disabledSkills) ? disabledSkills.map(item => String(item?.name).toLowerCase()) : []);
  const skills = (await providerSkillsService.listProviderSkills('mistral', { workspacePath: cwd }))
    .filter(skill => !disabled.has(skill.name.toLowerCase()));
  if (skills.length) add('skill', 'Charger les instructions complètes d’un skill disponible. Suivre ses instructions et résoudre ses fichiers relatifs depuis son dossier.', {
    name: { type: 'string', enum: skills.map(skill => skill.name) },
  }, ['name'], true, async (input, subagent) => {
    const skill = skills.find(item => item.name === text(input, 'name'));
    if (!skill) throw new Error('Skill indisponible dans ce dossier.');
    await guard('Read', { file_path: skill.sourcePath }, subagent);
    return `Dossier du skill : ${path.dirname(skill.sourcePath)}\n\n${await fs.readFile(skill.sourcePath, 'utf8')}`;
  });

  const configs = new Map<string, Record<string, unknown>>();
  for (const directory of [path.join(userHome, '.vibe'), path.join(cwd, '.vibe')]) {
    const config = readToml(path.join(directory, 'config.toml'));
    for (const server of Array.isArray(config.mcp_servers) ? config.mcp_servers : []) {
      if (server && typeof server.name === 'string') configs.set(server.name, server);
    }
  }
  for (const [name, server] of Object.entries(readJson(path.join(cwd, '.mcp.json')).mcpServers ?? {})) {
    if (!configs.has(name) && server && typeof server === 'object') configs.set(name, server as Record<string, unknown>);
  }
  let piecebridgeDeclared = false;
  if (unified) {
    for (const name of [...configs.keys()]) {
      if (name === UNIFIED_SERVER_NAME) piecebridgeDeclared = true;
      if (REPLACED_UNIFIED_SERVERS.has(name)) configs.delete(name);
    }
  }
  const settings = { ...readJson(path.join(cwd, '.claude', 'settings.json')), ...readJson(path.join(cwd, '.claude', 'settings.local.json')) };
  const disabledServers = new Set(Array.isArray(settings.disabledMcpServers) ? settings.disabledMcpServers : []);
  const registerServerTools = async (client: Client, name: string, coordination = false) => {
    let cursor: string | undefined;
    do {
      const page = await client.listTools(cursor ? { cursor } : {}, { timeout: 15000, signal });
      for (const tool of page.tools) {
        const toolName = `mcp__${name}__${tool.name}`;
        const apiName = /^[a-zA-Z0-9_-]{1,64}$/.test(toolName) ? toolName : `${toolName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48)}_${createHash('sha256').update(toolName).digest('hex').slice(0, 10)}`;
        tools.set(apiName, {
          name: toolName,
          readOnly: tool.annotations?.readOnlyHint === true,
          ...(coordination ? { coordination: true as const } : {}),
          definition: { type: 'function', function: { name: apiName, description: `${toolName}\n${tool.description ?? ''}`, parameters: tool.inputSchema } },
          execute: async (input, subagent) => {
            const guarded = await guard(toolName, input, subagent);
            const result = await client.callTool({ name: tool.name, arguments: guarded }, undefined, { timeout: 120000, signal });
            const blocks = Array.isArray(result.content) ? result.content : [];
            const content = blocks.map(block => {
              if (block.type === 'text') return block.text;
              if (block.type === 'image' || block.type === 'audio') return `[${block.type} : ${block.mimeType}]`;
              if (block.type === 'resource') return block.resource.text ?? block.resource.uri;
              if (block.type === 'resource_link') return block.uri;
              return JSON.stringify(block);
            }).join('\n') || JSON.stringify(result.structuredContent ?? result.toolResult) || '';
            if (result.isError) throw new Error(content);
            const identity = resolveCallIdentity(toolName, guarded, identityContext(subagent));
            if (identity && isFeatureRunIdentity(identity)) return checked(toolName, guarded, content, identity);
            return content;
          },
        });
      }
      cursor = page.nextCursor;
    } while (cursor);
  };
  try {
    if (unified && (unifiedLaunch || piecebridgeDeclared)) {
      signal.throwIfAborted();
      const started = unified.startFacade({
        ...(unifiedLaunch ?? { caseRoot: cwd, profile: 'dossier' }),
        mode: 'compact',
        subagent: unifiedLaunch?.subagent ?? (agentType || null),
        chat: unifiedLaunch?.chat ?? sessionContext.chat ?? null,
        turn: unifiedLaunch?.turn ?? sessionContext.turn ?? null,
      });
      if (!started.ok) {
        failures.push(`${UNIFIED_SERVER_NAME} : ${started.message}`);
      } else {
        facades.push(started.facade);
        const client = new Client({ name: 'piecemaker-mistral-sdk', version: '1.0.0' });
        clients.push(client);
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
        await started.facade.server.connect(serverTransport);
        await client.connect(clientTransport);
        await registerServerTools(client, UNIFIED_SERVER_NAME, unifiedLaunch?.profile === 'coordinateur');
      }
    }
    for (const [name, raw] of configs) {
      signal.throwIfAborted();
      if (raw.enabled === false || raw.disabled === true || disabledServers.has(name)) continue;
      const config = normalizeProviderConnector(raw);
      if (!config) { failures.push(`${name} : configuration invalide`); continue; }
      let client = new Client({ name: 'piecemaker-mistral-sdk', version: '1.0.0' });
      clients.push(client);
      try {
        if (config.transport === 'stdio') {
          await client.connect(new StdioClientTransport({
            command: config.command!, args: config.args, cwd,
            env: { ...Object.fromEntries(Object.entries(process.env).filter((entry): entry is [string, string] => typeof entry[1] === 'string')), ...config.env },
            stderr: 'ignore',
          }), { timeout: 15000, signal });
        } else {
          const url = new URL(config.url!);
          const requestInit = { headers: config.headers };
          try {
            await client.connect(new StreamableHTTPClientTransport(url, { requestInit }), { timeout: 15000, signal });
          } catch {
            await client.close();
            client = new Client({ name: 'piecemaker-mistral-sdk', version: '1.0.0' });
            clients.push(client);
            await client.connect(new SSEClientTransport(url, { requestInit }), { timeout: 15000, signal });
          }
        }
        await registerServerTools(client, name);
      } catch (error) {
        await client.close();
        failures.push(`${name} : ${error instanceof Error ? error.message : 'connexion impossible'}`);
      }
    }
  } catch (error) {
    await Promise.allSettled(clients.map(client => client.close()));
    throw error;
  }

  return {
    tools,
    turnEnd,
    instructions: `Skills disponibles (charger avec skill avant utilisation) :\n${skills.map(skill => `${skill.name} : ${skill.description}`).join('\n')}\n${failures.length ? `Serveurs MCP indisponibles :\n${failures.join('\n')}` : ''}`,
    close: async () => { await Promise.allSettled(clients.map(client => client.close())); await Promise.allSettled(facades.map(facade => facade.close())); },
  };
}
