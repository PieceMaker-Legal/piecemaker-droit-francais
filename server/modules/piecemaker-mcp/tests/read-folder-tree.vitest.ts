import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, expect, it, vi } from 'vitest';

import { DEFAULT_CLASSIFICATION } from '../../../../plugins/piecemaker-tabular-review/src/shared.js';
import { describeOperations } from '../index.js';

const result = describeOperations('dossier', { operations: ['features.case.read_folder_tree'] });
const description = result.ok && result.operations[0].disponible && result.operations[0].description;

it('distingue le plan commun des dossiers sur disque', () => {
  expect(description).toContain('filing plan for all cases');
  expect(description).toContain('folders on disk');
});

it('explique le type implicite des documents', () => {
  expect(description).toContain('optional document type (type)');
  expect(description).toContain('first-level folder name');
});

it('précise quand la proposition apparaît', () => {
  expect(description).toContain('proposition only when a change awaits the lawyer');
});

const project = fs.mkdtempSync(path.join(os.tmpdir(), 'folder-tree-'));
const home = path.join(project, '.piecemaker');
vi.stubEnv('HOME', project);
vi.stubEnv('USERPROFILE', project);
vi.stubEnv('PIECEMAKER_HOME', home);
fs.mkdirSync(home);
fs.writeFileSync(path.join(home, 'projects.json'), JSON.stringify({ sources: { test: [project] } }));
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(project, { recursive: true, force: true });
});

const { assistant } = await vi.importActual<{ assistant: (input: object, launchers: object) => Promise<unknown> }>(
  '../../../../plugins/piecemaker-tabular-review/src/server/assistant.js',
);
const read = () => assistant({ project, action: 'arborescence' }, {
  isRunning: () => false, launchAnalysis: vi.fn(), launchResearch: vi.fn(), appendDocuments: vi.fn(),
});

it('signale le plan par défaut uniquement si le plan enregistré est invalide', async () => {
  const dossiers = DEFAULT_CLASSIFICATION.map(({ name, explanation }) => ({ nom: name, explication: explanation }));
  expect(await read()).toEqual({ dossiers });
  for (const content of ['{', JSON.stringify({ arborescence: [{ name: 'Exemple' }], sceau: 'invalid' })]) {
    fs.writeFileSync(path.join(home, 'ontologie.json'), content);
    expect(await read()).toEqual({ dossiers, warning: expect.stringMatching(/invalid.*default.*lawyer must save.*Case index > Classement/) });
  }
});
