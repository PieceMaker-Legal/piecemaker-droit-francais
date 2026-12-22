import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);

test('LibreOffice reçoit un environnement minimal et un profil jetable par conversion', async (t) => {
  const previous = process.env;
  process.env = { ...previous, PATH: previous.PATH, SOFFICE_PATH: process.execPath, TEST_PRIVATE_TOKEN: 'secret', HTTPS_PROXY: 'http://localhost:1234' };
  t.after(() => { process.env = previous; });
  const calls = [];
  t.mock.method(childProcess, 'spawn', (_, args, options) => {
    calls.push({ args, options });
    throw new Error('échec simulé');
  });
  const { officeToPdf } = require('../vendor/websocket-server/lib/office-to-pdf.cjs');
  for (let i = 0; i < 2; i++) {
    await assert.rejects(officeToPdf('exemple.docx', '.'), /échec simulé/);
  }
  for (const { args, options } of calls) {
    const { env, cwd } = options;
    assert.equal(env.TEST_PRIVATE_TOKEN, undefined);
    assert.equal(env.HTTPS_PROXY, undefined);
    assert.equal(env.SOFFICE_PATH, undefined);
    assert.equal(env.PATH, previous.PATH);
    assert.equal(env.HOME, cwd);
    assert.equal(env.TMPDIR, cwd);
    assert.ok(args.includes('-env:UserInstallation=' + pathToFileURL(path.join(cwd, 'profile')).href));
    assert.ok(args.includes(path.resolve('exemple.docx')));
    assert.ok(args.includes(process.cwd()));
    assert.equal(fs.existsSync(cwd), false);
  }
  assert.notEqual(calls[0].options.cwd, calls[1].options.cwd);
});
