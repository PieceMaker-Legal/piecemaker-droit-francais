import { execFile } from 'node:child_process';
import { tracingChannel } from 'node:diagnostics_channel';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { Server } from 'node:net';
import path from 'node:path';
import { promisify } from 'node:util';

import { listCodexModels } from '../model-discovery/codex-catalog.js';
import { withStdioRpcServer } from '../model-discovery/stdio-rpc.js';

import { checkMistral } from './mistral.js';
import { download, metadata } from './registry.js';
import { providerEnvironment, providerSessions, providers, type Provider } from './sessions.js';

const requireModule = createRequire(import.meta.url);
const platform = `${process.platform}-${process.arch}`;
const packages = {
  codex: '@openai/codex',
  claude: '@anthropic-ai/claude-agent-sdk',
  mistral: '@mistralai/mistralai',
};

export function entry(provider: Provider, os = process.platform, arch = process.arch) {
  const windows = os === 'win32';
  if (provider === 'mistral') return 'esm/index.js';
  if (provider === 'claude') return windows ? 'claude.exe' : 'claude';
  const triple = `${arch === 'arm64' ? 'aarch64' : 'x86_64'}-${windows ? 'pc-windows-msvc' : 'apple-darwin'}`;
  return `vendor/${triple}/bin/codex${windows ? '.exe' : ''}`;
}

function bundledVersion(provider: Provider): string {
  const file = requireModule.resolve(provider === 'codex' ? '@openai/codex/bin/codex.js' : packages[provider]);
  const manifest = path.resolve(path.dirname(file), provider === 'claude' ? '.' : '..', 'package.json');
  return JSON.parse(readFileSync(manifest, 'utf8')).version;
}

function newer(version: string, previous: string) {
  return version.localeCompare(previous, 'en', { numeric: true }) > 0;
}

function installed(root: string, provider: Provider) {
  const directory = path.join(root, provider);
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap(name => {
    const version = /^(\d+\.\d+\.\d+)-[a-zA-Z0-9]{6}$/.exec(name)?.[1];
    const folder = path.join(directory, name);
    const file = path.join(folder, 'package', entry(provider));
    return version && existsSync(path.join(folder, 'ready')) && existsSync(file) ? [{ version, file, folder }] : [];
  }).sort((a, b) => b.version.localeCompare(a.version, 'en', { numeric: true }));
}

async function probe(provider: Provider, file: string) {
  if (provider === 'mistral') return checkMistral(file);
  if (provider === 'codex') {
    await withStdioRpcServer({ command: file, args: ['app-server'] }, listCodexModels, 30000);
    return;
  }
  const { stdout } = await promisify(execFile)(file, ['--version'], { timeout: 30000, windowsHide: true });
  if (!stdout.includes('Claude Code')) throw new Error('CLI Claude incompatible');
}

export async function stage(root: string, provider: Provider, version: string, prepare: (directory: string) => Promise<void>, check = probe) {
  const directory = path.join(root, provider);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const folder = await mkdtemp(path.join(directory, version + '-'));
  const file = path.join(folder, 'package', entry(provider));
  try {
    await prepare(folder);
    await check(provider, file);
    await writeFile(path.join(folder, 'ready'), version, { flag: 'wx' });
    return file;
  } catch (error) {
    await rm(folder, { recursive: true, force: true });
    throw error;
  }
}

export function prepareUpdates(home: string, changed: (provider: Provider) => void) {
  const root = path.join(home, 'providers', platform);
  const updates: Array<() => Promise<void>> = [];
  for (const provider of providers) {
    if (provider === 'claude' && process.env.CLAUDE_CLI_PATH) continue;
    const warn = (error: unknown) => console.warn(`[PieceMaker] ${provider} : mise à jour ignorée`, error);
    try {
      const bundled = bundledVersion(provider);
      const cached = installed(root, provider);
      const previous = cached.find(item => newer(item.version, bundled));
      if (previous) providerSessions.active.set(provider, previous.file);
      updates.push(async () => {
        try {
          const latest = await metadata(packages[provider]);
          const version = latest.version;
          if (!newer(version, previous?.version ?? bundled)) return;
          const release = provider === 'codex' ? await metadata(latest.name, `${version}-${platform}`)
            : provider === 'claude' ? await metadata(`${latest.name}-${platform}`, version) : latest;
          const file = await stage(root, provider, version, directory => download(release, directory));
          providerSessions.active.set(provider, file);
          changed(provider);
          console.info(`[PieceMaker] ${provider} ${version} disponible pour les nouvelles sessions`);
          for (const item of cached.slice(1)) await rm(item.folder, { recursive: true, force: true });
        } catch (error) { warn(error); }
      });
    } catch (error) { warn(error); }
  }
  return async () => {
    for (const update of updates) await update();
  };
}

export function afterListening(port: number, start: () => void) {
  const channel = tracingChannel('net.server.listen').asyncEnd;
  const listener = (message: unknown) => {
    const address = (message as { server: Server }).server.address();
    if (!address || typeof address === 'string' || address.port !== port) return;
    channel.unsubscribe(listener);
    setImmediate(start);
  };
  channel.subscribe(listener);
}

export function installProviderUpdates(runtime: Parameters<typeof providerSessions.install>[0], home: string, changed: (provider: Provider) => void) {
  if (!['darwin', 'win32'].includes(process.platform) || !['x64', 'arm64'].includes(process.arch)) return;
  const update = prepareUpdates(home, changed);
  providerSessions.install(runtime);
  process.env = providerEnvironment(process.env);
  afterListening(Number(process.env.SERVER_PORT || 3001), () => void update());
}
