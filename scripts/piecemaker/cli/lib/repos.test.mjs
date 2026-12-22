import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { resolveNodeRuntime } from './node-runtime.mjs';
import { rebuildNativeModules } from './repos.mjs';

function fixture(t, install) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-natif-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const module = path.join(directory, 'node_modules', 'natif');
  fs.mkdirSync(module, { recursive: true });
  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ name: 'exemple', version: '1.0.0', dependencies: { natif: '1.0.0' } }));
  fs.writeFileSync(path.join(module, 'package.json'), JSON.stringify({ name: 'natif', version: '1.0.0', main: 'index.js', scripts: { install } }));
  fs.writeFileSync(path.join(module, 'index.js'), "require('./binaire.js');");
  const steps = [];
  const rebuild = () => rebuildNativeModules({ key: 'exemple', label: 'exemple', directory }, resolveNodeRuntime(), { step: (text) => steps.push(text) }, ['natif', 'absent']);
  return { rebuild, steps };
}

test('recompile un module natif qui ne se charge pas, puis le laisse en place', (t) => {
  const { rebuild, steps } = fixture(t, 'node -e "fs.writeFileSync(\'binaire.js\', \'\')"');
  rebuild();
  assert.equal(steps.length, 1);
  rebuild();
  assert.equal(steps.length, 1);
});

test('échoue clairement si la recompilation ne répare rien', (t) => {
  const { rebuild } = fixture(t, 'node -e "0"');
  assert.throws(rebuild, /modules natifs inutilisables.*natif/);
});
