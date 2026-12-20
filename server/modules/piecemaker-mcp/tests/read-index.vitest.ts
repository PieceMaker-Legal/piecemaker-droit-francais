import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, expect, it, vi } from 'vitest';

import { REVIEW_FOLDER } from '../../../../plugins/piecemaker-tabular-review/src/shared.js';
import { describeOperations, findOperation } from '../index.js';

const project = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'index-')));
const home = path.join(project, '.piecemaker');
vi.stubEnv('HOME', project);
vi.stubEnv('USERPROFILE', project);
vi.stubEnv('PIECEMAKER_HOME', home);
fs.mkdirSync(home);
fs.writeFileSync(path.join(home, 'projects.json'), JSON.stringify({ sources: { test: [project] } }));
fs.mkdirSync(path.join(project, REVIEW_FOLDER), { recursive: true });
fs.writeFileSync(path.join(project, 'Résumé.md'), 'Exemple');
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(project, { recursive: true, force: true });
});

const { assistant } = await vi.importActual<{ assistant(input: object, launchers: object): Promise<unknown> }>(
  '../../../../plugins/piecemaker-tabular-review/src/server/assistant.js',
);
const { pmArgv } = await import('../../../piecemaker/vendor/piecemaker-plugin/scripts/lib/herisson.mjs');
const { run } = await import('../../../piecemaker/vendor/skills/Skill-PieceMaker/scripts/pm.mjs');
const { tabularIndex } = await import('../../../piecemaker/vendor/mcp/piecemaker/volets.mjs');
const file = 'index.json';
const save = (title = 'Case index', running = false) => {
  const rows = Array.from({ length: 52 }, (_, i) => ({
    id: String(i), label: 'Acte ' + i, status: ['done', 'cancelled', 'error', running ? 'running' : 'cancelled'][i] ?? 'cancelled',
    documents: [{ source: i === 1 ? 'Absent.md' : 'Résumé.md' }], error: i === 2 ? 'Read failed.' : undefined,
  }));
  fs.writeFileSync(path.join(project, REVIEW_FOLDER, file), JSON.stringify({
    title, templateName: title, category: 'documents', rows, columns: [{ index: 0 }], cells: { 0: { 0: { summary: 'Exemple' } } },
  }));
};
const command = async (argv: string[], running = false) => {
  const tabularFn = (input: { action: string }) => input.action === 'index' ? { fichier: file } : assistant(input, { isRunning: () => running });
  const deps = { tabularIndex, tabularFn, refuseIndex: vi.fn(), openPanel: () => ({ listening: false }) };
  const options = { cwd: project, deps };
  return JSON.parse(String(await run(argv, options)));
};

const read = (args = {}, running = false) => command(pmArgv('case', 'read_index', args), running);

it('describes the page and rejects invalid filters', () => {
  const id = 'features.case.read_index';
  const result = describeOperations('dossier', { operations: [id] });
  expect(result.ok && result.operations[0]).toMatchObject({ description: expect.stringMatching(/progress.*50 rows.*Filter/) });
  const contract = findOperation(id)?.contract as { inputSchema: { args: { parse(input: unknown): unknown } } };
  for (const input of [{ document: ' ' }, { document: 1 }, { status: 'done' }, { offset: -1 }, { offset: 1.5 }, { offset: '0' }, { extra: true }]) {
    expect(() => contract.inputSchema.args.parse(input)).toThrow();
  }
});

it('pages after filtering and keeps counts for the full index', async () => {
  save();
  const first = await read();
  expect(first.lignes).toHaveLength(50);
  expect(first).toMatchObject({ total: 52, avec_reponse: 1, sans_reponse: 51, sans_source: 1, offset_suivant: 50, message: expect.stringContaining('Use offset 50 for the next page.') });
  const last = await read({ status: 'unanswered', offset: 50 });
  expect(last).toMatchObject({ total: 52, correspondances: 51, lignes: [{ ligne: '51' }] });
  expect(last).not.toHaveProperty('offset_suivant');
});

it('explains why a cancelled index still has answers', async () => {
  save();
  expect(await read()).toMatchObject({ statut: 'cancelled', avec_reponse: 1, message: "At least one row was cancelled. 1 of 52 index rows are complete. Add or convert the missing source documents. Then get the lawyer's approval and call build_index. Use offset 50 for the next page." });
});

it('matches normalized paths and titles without case', async () => {
  save();
  expect(await read({ document: 'RÉSUMÉ'.normalize('NFD'), status: 'answered' })).toMatchObject({ lignes: [{ reponses: { 0: 'Exemple' } }] });
  expect(await read({ document: 'ACTE 51' })).toMatchObject({ lignes: [{ ligne: '51' }] });
  expect(await read({ document: 'Autre' })).toMatchObject({ lignes: [], message: expect.stringContaining('Change or remove') });
});

it('explains incomplete rows and shows progress', async () => {
  save('Case index', true);
  const result = await read({}, true);
  expect(result.message).toContain('Analysis is running. 1 of 52 index rows are complete.');
  expect(result.lignes.slice(1, 5).map((row: { raison: string }) => row.raison)).toEqual([
    'Source document missing from the case.', 'Read failed.', 'Analysis is running.', 'Waiting for analysis.',
  ]);
  expect(result.lignes[1]).not.toHaveProperty('reponses');
});

it('names build_index when no index exists', async () => {
  await expect(tabularIndex(async () => ({}), { action: 'lire', project })).rejects.toThrow(/No index.*build_index/);
});

it('uses the same options for the direct command', async () => {
  save();
  const args = { document: 'Acte', status: 'unanswered', offset: 50 };
  const flags = ['--document', 'Acte', '--status', 'unanswered', '--offset', '50'];
  expect(pmArgv('case', 'read_index', args)).toEqual(['dossier', 'index', 'lire', ...flags]);
  expect(await command(['dossier', 'case-index', 'lire', ...flags])).toEqual(await read(args));
});

it('keeps all rows and empty answers for read_review', async () => {
  save('Exemple');
  const result = await command(pmArgv('tabular_review', 'read_review', { file }));
  expect(result.lignes).toHaveLength(52);
  expect(result.lignes[1]).toMatchObject({ reponses: { 0: '' } });
  expect(result).not.toHaveProperty('message');
});
