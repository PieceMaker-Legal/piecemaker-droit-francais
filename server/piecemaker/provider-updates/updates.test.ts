import assert from 'node:assert/strict';
import { tracingChannel } from 'node:diagnostics_channel';
import { mkdtemp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';

import { buildCodexClientOptions } from '../library/codex-options.js';
import { codexAppServer } from '../model-discovery/codex-catalog.js';

import { mistralSdk } from './mistral.js';
import { verifyRelease } from './registry.js';
import { providerEnvironment, providerSessions, providers } from './sessions.js';

import { afterListening, entry, prepareUpdates, stage } from './index.js';

test('la recherche attend la mise en écoute du serveur PieceMaker', async () => {
  let starts = 0;
  afterListening(34567, () => starts++);
  const listen = (port: number) => tracingChannel('net.server.listen').asyncEnd.publish({ server: { address: () => ({ port }) } });
  listen(34566);
  await setImmediate();
  assert.equal(starts, 0);
  listen(34567);
  assert.equal(starts, 0);
  listen(34567);
  await setImmediate();
  assert.equal(starts, 1);
});

test('les conversations gardent leur version, y compris la version embarquée', async t => {
  t.after(() => providerSessions.active.clear());
  const environment = providerEnvironment({});
  const runtime = {
    async run(provider: string, _command: string, _options: object, _writer: unknown) {
      await setImmediate();
      if (provider === 'codex') return buildCodexClientOptions([]).codexPathOverride;
      if (provider === 'claude') return environment.CLAUDE_CLI_PATH;
      return providerSessions.current('mistral');
    },
  };
  providerSessions.install(runtime);
  for (const provider of providers) {
    const run = (sessionId: string) => runtime.run(provider, '', { sessionId }, {});
    const first = run('a');
    providerSessions.active.set(provider, 'v1');
    const second = run('b');
    providerSessions.active.set(provider, 'v2');
    assert.deepEqual(await Promise.all([first, second, run('c'), run('a'), run('b')]), [undefined, 'v1', 'v2', undefined, 'v1']);
  }
  assert.equal(codexAppServer().command, 'v2');
  assert.equal(providerEnvironment({ CLAUDE_CLI_PATH: 'manuel' }).CLAUDE_CLI_PATH, 'manuel');
});

test('une version rejetée reste invisible, la dernière version validée fonctionne hors ligne', async t => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'pm-update-'));
  t.after(async () => {
    providerSessions.active.clear();
    await rm(home, { recursive: true, force: true });
  });
  const root = path.join(home, 'providers', `${process.platform}-${process.arch}`);
  const prepare = async (directory: string) => {
    const file = path.join(directory, 'package', entry('codex'));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, '');
  };
  const old = await stage(root, 'codex', '99.9.0', prepare, async () => {});
  await assert.rejects(stage(root, 'codex', '99.10.0', prepare, async () => { throw new Error('incompatible'); }), /incompatible/);
  assert.equal((await readdir(path.join(root, 'codex'))).length, 1);
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async () => { requests++; throw new Error('offline'); });
  t.mock.method(console, 'warn', () => {});
  const update = prepareUpdates(home, assert.fail);
  assert.equal(requests, 0);
  assert.equal(providerSessions.current('codex'), old);
  await update();
  assert.ok(requests >= 2);
  assert.equal(providerSessions.current('codex'), old);
  const next = await stage(root, 'codex', '99.10.0', prepare, async () => {});
  prepareUpdates(home, assert.fail);
  assert.equal(providerSessions.current('codex'), next);
});

test('les chemins natifs distinguent Windows et macOS', () => {
  assert.equal(entry('codex', 'win32', 'x64'), 'vendor/x86_64-pc-windows-msvc/bin/codex.exe');
  assert.equal(entry('codex', 'darwin', 'arm64'), 'vendor/aarch64-apple-darwin/bin/codex');
  assert.equal(entry('claude', 'win32', 'x64'), 'claude.exe');
  assert.equal(entry('claude', 'darwin', 'arm64'), 'claude');
});

test('une signature npm invalide interdit le téléchargement', () => {
  assert.throws(() => verifyRelease({
    name: '@openai/codex', version: '1.0.0',
    dist: { tarball: 'https://registry.npmjs.org/pkg.tgz', integrity: 'sha512-test', signatures: [{ sig: 'abc' }] },
  }), /Signature/);
});

test('le SDK Mistral en cache retrouve les dépendances de PieceMaker', async t => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'pm-sdk-'));
  t.after(() => rm(home, { recursive: true, force: true }));
  const file = path.join(home, 'index.mjs');
  await writeFile(file, "import { z } from 'zod/v4'; export const SDK_METADATA = { sdkVersion: z.string().parse('4.0.0') };");
  assert.equal((await mistralSdk(file)).SDK_METADATA.sdkVersion, '4.0.0');
});
