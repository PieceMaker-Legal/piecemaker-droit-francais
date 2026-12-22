import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, expect, it, vi } from 'vitest';

import { DEFAULT_CLASSIFICATION } from '../../../../plugins/piecemaker-tabular-review/src/shared.js';
import { createDispatchSession, describeOperations } from '../index.js';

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

const operation = 'features.case.propose_folder_tree';
const proposal = describeOperations('dossier', { operations: [operation] });
const contract = proposal.ok && proposal.operations[0].disponible && proposal.operations[0];

async function submit(args: Record<string, unknown>) {
  const session = createDispatchSession({ profile: 'dossier', caseRoot: project });
  try {
    return await session.call('act', operation, args);
  } finally {
    await session.close();
  }
}

it('exige la liste pour proposer un plan', async () => {
  expect(await submit({})).toMatchObject({ refused: true, message: 'Invalid arguments. folders: required array.' });
  expect(contract).toMatchObject({ inputSchema: { required: ['folders'] } });
});

it('indique les clés manquantes et inconnues et limite la liste à 1–30 dossiers', async () => {
  expect(await submit({ folders: [{ explication: 'Exemple' }] })).toMatchObject({ message: expect.stringContaining('folders[0].nom: required') });
  expect(await submit({ folders: [{ name: 'Contrats', explanation: 'Exemple' }] })).toMatchObject({
    message: expect.stringContaining('Unknown parameter: folders[0].name, folders[0].explanation'),
  });
  for (const folders of [[], Array(31).fill({ nom: 'Exemple' })]) {
    expect(await submit({ folders })).toMatchObject({ refused: true, reason: 'invalid_arguments' });
  }
});

it('décrit les règles du nom dans le schéma fermé', () => {
  expect(contract).toMatchObject({ inputSchema: { properties: { folders: { minItems: 1, maxItems: 30, items: {
    required: ['nom'], additionalProperties: false, properties: {
      nom: { pattern: '^[^:*?"<>|]*$', description: expect.stringContaining('start with a dot') },
      explication: { type: 'string' }, type: { description: expect.stringContaining('first-level folder name') },
    },
  } } } } });
});

it.each([
  ['.secret', 'Do not start a folder name with a dot'],
  ['Exemple\\ .secret', 'Do not start a folder name with a dot'],
  ['Exemple//Suite', 'Give each folder a name'],
  ['Exemple?', 'Do not use : * ? " < > |'],
  ['Exem\tple', 'Do not use control characters'],
  ['x'.repeat(201), 'Use at most 200 characters'],
  ['Tabular Review/Exemple', 'Do not use "Tabular Review" as the first folder'],
])('refuse le nom %s avant tout appel à l’application', async (nom, rule) => {
  expect(await submit({ folders: [{ nom }] })).toMatchObject({
    refused: true, reason: 'invalid_arguments', message: 'Invalid arguments. folders[0].nom: ' + rule + '.',
  });
});

it('compare les chemins sans tenir compte de la casse après normalisation', async () => {
  expect(await submit({ folders: [{ nom: 'Exemple/Suite' }, { nom: '/EXEMPLE \\ suite/' }] })).toMatchObject({
    refused: true, message: 'Invalid arguments. folders: Use each folder path only once, regardless of case.',
  });
});

it('accepte les noms valides après normalisation sans soumettre de proposition', async () => {
  const folders = [' /' + 'x'.repeat(200) + '/ ', 'Exemple\\ Tabular Review', 'A.b/\tSuite', 'tabular review'].map(nom => ({ nom }));
  expect(await submit({ folders, unknown: true })).toMatchObject({
    message: 'Invalid arguments. Unknown parameter: unknown. Parameters: folders, reason.',
  });
});

it('explique la liste complète, le remplacement et l’absence de déplacement après acceptation', () => {
  expect(contract && contract.description).toMatch(/all cases.*read_folder_tree.*complete list.*omitted folder.*removal.*replaces.*No files move, even after acceptance/);
});
