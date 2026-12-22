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
    title, templateName: title, category: 'documents', rows, columns: [{ index: 0, name: 'Résumé', prompt: 'Summarize.', format: 'text' }], cells: { 0: { 0: { summary: 'Exemple' } } },
  }));
};
const commandText = async (argv: string[], running = false) => {
  const tabularFn = (input: { action: string }) => input.action === 'index' ? { fichier: file } : assistant(input, { isRunning: () => running });
  const deps = { tabularIndex, tabularFn, refuseIndex: vi.fn(), openPanel: () => ({ listening: false }) };
  const options = { cwd: project, deps };
  return String(await run(argv, options));
};

const command = async (argv: string[], running = false) => JSON.parse(await commandText(argv, running));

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

it('pages review answers and keeps empty answers', async () => {
  save('Exemple');
  const page = (offset: number) => commandText(pmArgv('tabular_review', 'read_review', { file, offset }));
  const first = await page(0);
  expect(first).toContain('File: index.json | Name: Exemple | Kind: document analysis | Status:');
  expect(first).toContain('Rows done/total: 1/52\nQ0: Résumé | Format: text');
  expect(first.match(/^Row /gm)).toHaveLength(50);
  expect(first).toMatch(/Row 1: .+ \| Status: done \| Q0: Exemple\nRow 2: .+ \| Status: cancelled \| Q0: \n/);
  expect(first).toMatch(/Rows 1-50 of 52. Call read_review with offset 50 for more\.$/);
  const last = await page(50);
  expect(last.match(/^Row /gm)).toHaveLength(2);
  expect(last).toContain('Row 51:');
  expect(last).toMatch(/Rows 51-52 of 52\. Call rerun_review with file\.$/);
});

const change = (questions: object[], running = false) => command(pmArgv('case', 'add_index_columns', { questions }), running);
const stored = () => JSON.parse(fs.readFileSync(path.join(project, REVIEW_FOLDER, file), 'utf8'));

it('requires strict column questions for the case index and reviews', () => {
  const description = describeOperations('dossier', { operations: ['features.case.add_index_columns'] });
  expect(description.ok && description.operations[0]).toMatchObject({
    description: expect.stringMatching(/edit or remove.*deletes.*approval/),
    inputSchema: { required: ['questions'], properties: { questions: {
      minItems: 1, maxItems: 40, items: { additionalProperties: false, properties: {
        format: { enum: ['text', 'list', 'date', 'amount', 'yes_no', 'tags'] }, supprimer: { const: true },
      } },
    } } },
  });
  const parse = (id: string, questions: unknown) => {
    const contract = findOperation('features.' + id)?.contract as { inputSchema: { args: { parse(input: unknown): unknown } } };
    return contract.inputSchema.args.parse(id === 'case.add_index_columns' ? { questions } : { file, questions });
  };
  const invalid = [{ titre: 'Test', consigne: 'Test' }, { consigne: 'Test', format: 'nombre' }, { nom: 'Test' },
    { colonne: 0 }, { supprimer: true }, { colonne: 0, supprimer: false }, { colonne: 0, supprimer: true, nom: 'Test' },
    { consigne: 'Test', format: 'tags' }, { consigne: 'Test', etiquettes: ['A'] }];
  for (const questions of [{}, [], Array(41).fill({ consigne: 'Test' }), ...invalid.map(entry => [entry])]) {
    expect(() => parse('case.add_index_columns', questions)).toThrow();
    expect(() => parse('tabular_review.add_columns', questions)).toThrow();
  }
  const id = 'features.tabular_review.add_columns';
  const review = describeOperations('dossier', { operations: [id] });
  expect(review.ok && review.operations[0]).toMatchObject({ inputSchema: {
    required: ['file', 'questions'], properties: { questions: { items: { additionalProperties: false,
      properties: { format: { enum: ['text', 'list', 'date', 'amount', 'yes_no', 'tags'] } },
    } } },
  } });
  for (const key of ['ai', 'ai_model']) {
    expect(() => pmArgv('tabular_review', 'add_columns', { file, questions: [{ consigne: 'Test' }], [key]: 'mistral' })).toThrow(key);
  }
});

it('rejects duplicate names and rolls back earlier changes', async () => {
  save();
  const before = stored();
  const add = { consigne: 'Date' };
  await expect(change([{ consigne: ' RÉSUMÉ '.normalize('NFD') }])).rejects.toThrow('questions[0].nom: Column 0 already has this name.');
  const conflict = 'questions[1].nom: questions[0] already has this name. Use a different name.';
  await expect(change([{ colonne: 0, nom: 'Date' }, add])).rejects.toThrow(conflict);
  await expect(change([add, add])).rejects.toThrow(conflict);
  await expect(change([add, { colonne: 0, nom: 'date' }])).rejects.toThrow(conflict);
  await expect(change([{ colonne: 0, supprimer: true }, { colonne: 9, nom: 'Test' }])).rejects.toThrow('questions[1].colonne: Column 9');
  expect(stored()).toEqual(before);
});

it('returns a short summary and keeps answers after edits', async () => {
  save();
  const result = await change([{ consigne: 'Date', format: 'date' }, { colonne: 0, consigne: 'List facts.', format: 'list' }]);
  expect(JSON.stringify(result).length).toBeLessThan(2000);
  expect(result).toMatchObject({
    added: [{ number: 1, name: 'Date', format: 'date' }], edited: [{ number: 0, name: 'Résumé', format: 'list' }],
    total: 2, message: expect.stringMatching(/no answers.*edited columns did not change.*approval.*build_index/),
  });
  expect(stored().cells[0][0].summary).toBe('Exemple');
});

it('requires no analysis after a rename', async () => {
  save();
  expect((await change([{ colonne: 0, nom: 'Title' }])).message).toBe('No analysis is necessary.');
});

it('explains how to replace existing answers after an edit', async () => {
  save();
  const { message } = await change([{ colonne: 0, consigne: 'List facts.' }]);
  expect(message).toBe("The answers of the edited columns did not change. They answer the previous question. To get new answers, get the lawyer's approval, remove the column, add it again, then call build_index.");
});

it('removes the answers with the column', async () => {
  save();
  expect(await change([{ colonne: 0, supprimer: true }])).toMatchObject({ removed: [{ number: 0, name: 'Résumé', format: 'text' }], total: 0, message: expect.stringContaining('No analysis is necessary.') });
  expect(stored().cells[0]).toEqual({});
});

it('explains index restrictions in English', async () => {
  save();
  await expect(change([{ consigne: 'Test' }], true)).rejects.toMatchObject({ message: 'Wait for the analysis to finish. Then call add_index_columns again.' });
  await expect(tabularIndex(async () => ({}), { action: 'colonnes', project })).rejects.toThrow(/No index.*build_index/);
  await expect(change([{ colonne: 0, etiquettes: ['A'] }])).rejects.toThrow('questions[0].etiquettes: Use labels only with format tags.');
  const review = stored();
  review.columns = Array.from({ length: 40 }, (_, index) => ({ ...review.columns[0], index }));
  review.columns[0].action = 'classify';
  fs.writeFileSync(path.join(project, REVIEW_FOLDER, file), JSON.stringify(review));
  await expect(change([{ consigne: 'Test' }])).rejects.toThrow('questions[0].consigne: The index can have up to 40 columns.');
  await expect(change([{ colonne: 0, format: 'date' }])).rejects.toThrow('questions[0].format: You can only change nom for the classification column.');
});

it('checks direct index commands', async () => {
  const questions = [{ consigne: 'Test', format: 'nombre' }];
  save();
  const direct = (items: object[]) => command(['dossier', 'index', 'colonnes', '--questions', JSON.stringify(items)]);
  await expect(direct(questions)).rejects.toThrow('questions[0].format: Use text, list, date, amount, yes_no, tags');
  const result = await direct([{ consigne: 'Test' }]);
  expect(result.message).toContain('build_index');
  expect(result).not.toHaveProperty('lignes');
});

const changeReview = (questions: object[], running = false, name = file) =>
  commandText(pmArgv('tabular_review', 'add_columns', { file: name, questions }), running);

it('explains how to correct review column requests', async () => {
  save('Example');
  await expect(commandText(['tabular_review', 'colonnes'])).rejects.toThrow('Set file to a review file from list_reviews.');
  await expect(changeReview([], false, 'missing.json')).rejects.toThrow('Unknown review: missing.json. Call list_reviews to get review files.');
  await expect(changeReview([])).rejects.toThrow('Add at least one question.');
  await expect(changeReview([{ consigne: 'Date' }], true)).rejects.toThrow('Then call add_columns again.');
});

it('rejects unknown keys and duplicate review names without saving earlier changes', async () => {
  save('Example');
  const before = stored();
  await expect(changeReview([{ titre: 'Test', consigne: 'Date' }])).rejects.toThrow(/titre.*Expected keys: nom, consigne, format, etiquettes, colonne, supprimer/);
  await expect(changeReview([{ consigne: 'Date' }, { consigne: 'résumé' }])).rejects.toThrow('Column Q0 already has the name "Résumé"');
  expect(stored()).toEqual(before);
});

it('reports only changed review columns and the next step', async () => {
  save('Example');
  expect(await changeReview([{ consigne: 'Date', format: 'date' }, { colonne: 0, nom: 'Title' }])).toBe(
    'File: index.json\nAdded:\nQ1: Date | Format: date\nEdited:\nQ0: Title | Format: text\nCall rerun_review with file index.json to fill the new columns.');
  expect(await changeReview([{ colonne: 0, supprimer: true }])).toContain('Removed:\nQ0: Title | Format: text');
  expect(stored().columns).toHaveLength(1);
});

it('limits rerun_review to a required file and optional AI settings', () => {
  const id = 'features.tabular_review.rerun_review';
  const result = describeOperations('dossier', { operations: [id] });
  if (!result.ok || !('inputSchema' in result.operations[0])) throw new Error(id);
  const schema = result.operations[0].inputSchema as { properties: Record<string, unknown> };
  expect(Object.keys(schema.properties).sort()).toEqual(['ai', 'ai_model', 'file']);
  expect(schema).toMatchObject({ required: ['file'], properties: { ai: { enum: ['claude', 'codex', 'mistral'] } } });
  expect(pmArgv('tabular_review', 'rerun_review', { file: 'Example.json', ai: 'codex', ai_model: 'example' }))
    .toEqual(['tabular_review', 'relancer', '--fichier', 'Example.json', '--ia', 'codex', '--modele-ia', 'example']);
});

it('requires only file for read-only quotation checks', () => {
  const id = 'features.tabular_review.verify_review';
  const result = describeOperations('dossier', { operations: [id] });
  if (!result.ok || !('inputSchema' in result.operations[0])) throw new Error(id);
  expect(result.operations[0]).toMatchObject({ annotations: { readOnlyHint: true }, inputSchema: { required: ['file'] } });
  const contract = findOperation(id)?.contract as { inputSchema: { args: { parse(input: unknown): unknown } } };
  expect(() => pmArgv('tabular_review', 'verify_review', {})).toThrow('verify_review: missing parameter(s) file. Parameters: file.');
  expect(() => contract.inputSchema.args.parse({})).toThrow('Set file to a review file from list_reviews');
  expect(() => contract.inputSchema.args.parse({ file, ai: 'claude' })).toThrow();
  expect(Object.keys((result.operations[0].inputSchema as { properties: object }).properties)).toEqual(['file']);
});

const verify = (name: string) => commandText(pmArgv('tabular_review', 'verify_review', { file: name }));
const quotationReview = (quotes: string[]) => {
  const target = path.join(project, REVIEW_FOLDER, 'Review.json');
  const citations = quotes.map(quote => ({ document: 'Résumé.md', quote, verified: quote !== 'EXEMPLE' }));
  fs.writeFileSync(target, JSON.stringify({
    title: 'Review', category: 'documents', columns: [{ index: 2, name: 'Summary' }],
    rows: [{ id: 'a', label: 'Example', status: 'done', documents: [{ source: 'Résumé.md' }] }],
    cells: { a: { 2: { summary: 'Example', citations } } },
  }));
  return target;
};

it('checks current text without changing stored verification flags', async () => {
  const target = quotationReview(['EXEMPLE', 'Exemple']);
  const before = fs.readFileSync(target, 'utf8');
  expect(await verify('Review.json')).toBe('File: Review.json\nAnswers with quotations: 1\nQuotations found: 2\nQuotations not found: 0\nAll quotations match the source documents.');
  expect(fs.readFileSync(target, 'utf8')).toBe(before);
});

it('limits missing quotation details to ten and counts the rest', async () => {
  quotationReview(Array(12).fill('Absent'));
  const output = await verify('Review.json');
  expect(output).toContain('Quotations found: 0\nQuotations not found: 12');
  expect(output.match(/Row 1 \(Example\), Q2: quotation not found in Résumé.md/g)).toHaveLength(10);
  expect(output).toContain('... and 2 more\nCall read_review with file Review.json to see the answers. Call rerun_review with file Review.json to answer the rows again.');
});

it('reports review status when there are no quotations', async () => {
  quotationReview([]);
  expect(await verify('Review.json')).toContain('No quotations to verify. Status: done.\nCall read_review with file Review.json to see the answers.');
});

it('rejects unknown review files before checking quotations', async () => {
  await expect(verify('Unknown.json')).rejects.toThrow('Unknown review: Unknown.json. Call list_reviews to get review files.');
});
