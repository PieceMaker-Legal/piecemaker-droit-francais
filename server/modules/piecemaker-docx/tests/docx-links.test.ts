import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import JSZip from 'jszip';

import { createDocxNoteCitationsLocalRouter, summarizeDocxSources, linkDocxNoteSources, readDocxNoteCitations, resolveDocxNoteSource } from '@/modules/piecemaker-docx/index.js';

const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

async function docx(notes: Array<{ id: number; text: string }>) {
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:p>${notes.map(({ id }) => `<w:r><w:footnoteReference w:id="${id}"/></w:r>`).join('')}</w:p></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}">${notes.map(({ id, text }) => `<w:footnote w:id="${id}"><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:footnote>`).join('')}</w:footnotes>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function project(t: TestContext, notes = [{ id: 7, text: 'note fictive' }]) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-docx-links-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, 'acte.docx'), await docx(notes));
  return root;
}

function legalSource(text: string, validity?: { from: string; to: string | null }) {
  return async (_project: string, id: string) => ({
    kind: 'texte' as const,
    title: 'Texte officiel fictif',
    text,
    ...(id.endsWith('002') ? {} : validity ? { validity } : {}),
  });
}

test('refuse un lot invalide sans enregistrer la première liaison', async (t) => {
  const root = await project(t);
  await writeFile(path.join(root, 'source.txt'), 'Passage fictif vérifié.');

  await assert.rejects(
    linkDocxNoteSources(root, 'acte.docx', [
      { note: 1, piece: 'source.txt', quote: 'Passage fictif' },
      { note: 2, piece: 'source.txt', quote: 'Passage fictif' },
    ]),
    (error: unknown) => error instanceof Error && /Liaison 2/.test(error.message),
  );

  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7)).status, 'ordinary');
});

test('lie un extrait Excel à la feuille et à la cellule indiquées', async (t) => {
  const root = await project(t);
  const workbook = new JSZip();
  workbook.file('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Données fictives" sheetId="1" r:id="rId1"/></sheets></workbook>');
  workbook.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  workbook.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="4"><c r="C4" t="inlineStr"><is><t>valeur fictive</t></is></c></row></sheetData></worksheet>');
  await writeFile(path.join(root, 'tableau-fictif.xlsx'), await workbook.generateAsync({ type: 'nodebuffer' }));

  const link = { note: 1, piece: 'tableau-fictif.xlsx', sheet: 'Données fictives', cell: 'C4', quote: 'autre' };
  for (const [change, english] of [
    [{ sheet: 'Absent' }, 'sheet was not found.'],
    [{ cell: 'C5' }, 'cell is empty.'],
    [{ cell: '???' }, 'cell address is invalid. Use the A1 format.'],
    [{ cell: 'C4:C5' }, 'cell address is invalid. Use the A1 format.'],
    [{}, 'The cell value differs from quote.'],
  ] as const) {
    await assert.rejects(linkDocxNoteSources(root, 'acte.docx', [{ ...link, ...change }], undefined, false, true), { english });
  }
  const [linked] = await linkDocxNoteSources(root, 'acte.docx', [
    { note: 1, piece: 'tableau-fictif.xlsx', sheet: 'Données fictives', cell: 'C4', quote: 'valeur fictive' },
  ]);
  const resolved = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, linked.sources[0].id);

  assert.equal(linked.status, 'verified');
  assert.equal(resolved.kind, 'spreadsheet');
  if (resolved.kind === 'spreadsheet') {
    assert.equal(resolved.result.status, 'verified');
    assert.equal(resolved.result.sheet, 'Données fictives');
    assert.deepEqual(resolved.result.cells.map(({ address, value }) => ({ address, value })), [{ address: 'C4', value: 'valeur fictive' }]);
  }
});

test('conserve deux extraits juridiques distincts d’une même source', async (t) => {
  const root = await project(t);
  const text = 'Début. Premier passage fictif. Milieu. Second passage fictif. Fin.';

  const [linked] = await linkDocxNoteSources(root, 'acte.docx', [
    { note: 1, legal_id: 'LEGIARTI000000000001', quotes: ['Premier passage fictif', 'Second passage fictif'] },
  ], legalSource(text));
  const read = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7);
  const resolved = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, linked.sources[0].id);

  assert.equal(read.sources.length, 1);
  assert.deepEqual(read.sources[0].quotes.map(({ quote }) => quote), ['Premier passage fictif', 'Second passage fictif']);
  assert.equal(resolved.kind, 'legal');
  if (resolved.kind === 'legal') {
    assert.equal(resolved.result.status, 'verified');
    assert.deepEqual(resolved.result.matches.map(({ quote }) => quote), ['Premier passage fictif', 'Second passage fictif']);
  }
});

test('rapporte séparément la vigueur à la date demandée', async (t) => {
  const root = await project(t, [
    { id: 7, text: 'note une' },
    { id: 8, text: 'note deux' },
    { id: 9, text: 'note trois' },
  ]);
  const text = 'Une règle fictive est en vigueur.';
  const [current, expired, unknown] = await linkDocxNoteSources(root, 'acte.docx', [
    { note: 1, legal_id: 'LEGIARTI000000000001', quote: 'règle fictive', date: '2024-06-01' },
    { note: 2, legal_id: 'LEGIARTI000000000001', quote: 'règle fictive', date: '2025-01-01' },
    { note: 3, legal_id: 'LEGIARTI000000000002', quote: 'règle fictive', date: '2024-06-01' },
  ], legalSource(text, { from: '2022-01-01', to: '2025-01-01' }));
  const results = await Promise.all([
    resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, current.sources[0].id),
    resolveDocxNoteSource(root, 'acte.docx', 'footnote', 8, expired.sources[0].id),
    resolveDocxNoteSource(root, 'acte.docx', 'footnote', 9, unknown.sources[0].id),
  ]);

  assert.deepEqual(results.map((result) => result.kind === 'legal' ? result.result.validityAtRequestedDate : result.kind), [
    'in-force', 'out-of-force', 'unknown',
  ]);
  assert.deepEqual(results.map((result) => result.kind === 'legal' ? result.result.requestedDate : undefined), [
    '2024-06-01', '2025-01-01', '2024-06-01',
  ]);
  const summary = await summarizeDocxSources(root, 'acte.docx');
  assert.deepEqual(summary.counts, { vert: 1, jaune: 1, rouge: 1 });
  assert.deepEqual(summary.anomalies.map(({ type, number }) => [type, number]), [['footnote', 2], ['footnote', 3]]);
});

test('préciser le contexte lève une ambiguïté sans laisser les anciennes occurrences', async (t) => {
  const root = await project(t);
  await writeFile(path.join(root, 'source.txt'), 'Avant passage fictif après. Autre passage fictif fin.');
  const link = { note: 1, piece: 'source.txt', quote: 'passage fictif' };
  const [first] = await linkDocxNoteSources(root, 'acte.docx', [link]);
  assert.equal(first.status, 'ambiguous');
  const [miss] = await linkDocxNoteSources(root, 'acte.docx', [{ ...link, context: 'absent' }], undefined, false, true);
  assert.equal('contextMiss' in miss && miss.contextMiss, true);
  assert.equal(miss.sources[0].quotes.length, 2);
  const [refined] = await linkDocxNoteSources(root, 'acte.docx', [{ ...link, context: 'Autre passage' }]);
  assert.equal(refined.status, 'verified');
  assert.equal(refined.sources.length, 1);
  assert.equal(refined.sources[0].quotes.length, 1);
});

test('plusieurs extraits d’un article ne demandent qu’une lecture et une relance ne crée pas de doublon', async (t) => {
  const root = await project(t);
  const reference = { note: 1, legal_id: 'LEGIARTI000000000001' };
  let reads = 0;
  const source = legalSource('Premier passage. Second passage.');
  const read = async (project: string, id: string) => {
    reads += 1;
    return source(project, id);
  };
  const links = [{ ...reference, quote: 'Premier passage' }, { ...reference, quote: 'Second passage' }];
  await linkDocxNoteSources(root, 'acte.docx', links, read);
  assert.equal(reads, 1);
  const [repeated] = await linkDocxNoteSources(root, 'acte.docx', links, read);
  assert.equal(repeated.sources.length, 1);
  assert.equal(repeated.sources[0].quotes.length, 2);
});

function post(root: string, input: object) {
  const router = createDocxNoteCitationsLocalRouter({ getProjectPath: () => ({ project_path: root }) }, () => true, async (_, id) => {
    if (id.endsWith('003')) throw new Error('Failure in ' + root);
    return null;
  });
  const body = { language: 'en', document: 'acte.docx', note: 1, extrait: 'quote', ...input };
  return new Promise<unknown>((resolve, reject) => {
    router({ method: 'POST', url: '/docx-note-citations', headers: {}, body } as never,
      { status() { return this; }, json: resolve } as never, reject);
  });
}

test('never returns system errors or absolute paths for missing or unreadable sources', async t => {
  const root = await project(t);
  for (const input of [{ piece: 'docs/absent.docx' }, { piece: 'absent.xlsx', feuille: 'A', cellule: 'B2' }]) {
    assert.deepEqual(await post(root, input), { error: 'piece was not found in the case folder: ' + input.piece });
  }
  await writeFile(path.join(root, 'bad.xlsx'), 'invalid');
  assert.deepEqual(await post(root, { piece: 'bad.xlsx', feuille: 'A', cellule: 'B2' }), { error: 'Cannot save the link.' });
  assert.deepEqual(await post(root, { juridique: 'LEGIARTI000000000003' }), { error: 'Cannot save the link.' });
});

test('only explicit English requests change the route language', async t => {
  const root = await project(t);
  assert.deepEqual(await post(root, { language: undefined }), { error: 'Indiquez une seule source : legal_id ou piece.' });
  assert.deepEqual(await post(root, {}), { error: 'Specify piece or legal_id.' });
});

test('only batch errors identify the original zero-based index', async t => {
  const root = await project(t);
  const link = { note: 1, piece: 'source.txt', quote: 'quote' };
  await writeFile(path.join(root, link.piece), link.quote);
  assert.deepEqual(await post(root, { links: [link, link, { ...link, note: 2 }] }), { error: 'links[2]: footnote 2 was not found in document. Nothing was saved.' });
  assert.deepEqual(await post(root, { piece: link.piece, note: 2 }), { error: 'footnote 2 was not found in document.' });
});

test('reports the field outside the case without disclosing its path', async t => {
  const root = await project(t);
  const piece = '../../Absent.docx';
  assert.deepEqual(await post(root, { piece }), { error: 'piece must be in the case folder.' });
  assert.deepEqual(await post(root, { piece: '../Absent.xlsx', feuille: 'A', cellule: 'B2' }), { error: 'piece must be in the case folder.' });
  assert.deepEqual(await post(root, { links: [{ note: 1, piece, quote: 'quote' }] }), { error: 'links[0]: piece must be in the case folder. Nothing was saved.' });
  assert.deepEqual(await post(root, { document: piece }), { error: 'document must be in the case folder.' });
});

test('distinguishes a missing document from a non-DOCX document', async t => {
  const root = await project(t);
  await writeFile(path.join(root, 'file.txt'), 'text');
  assert.deepEqual(await post(root, { document: 'file.txt' }), { error: 'document must be a DOCX file.' });
  assert.deepEqual(await post(root, { document: 'missing.docx' }), { error: 'document was not found in the case folder: missing.docx' });
});

test('distinguishes unsupported files, missing spreadsheet coordinates and absent quotes', async t => {
  const root = await project(t);
  await writeFile(path.join(root, 'file.txt'), 'text');
  assert.match(JSON.stringify(await post(root, { piece: 'file.pptx' })), /PDF, DOCX, TXT, MD, CSV, JSON or XLSX/);
  assert.deepEqual(await post(root, { piece: 'file.xlsx' }), { error: 'Specify sheet and cell for an .xlsx piece.' });
  assert.deepEqual(await post(root, { piece: 'file.txt' }), { error: 'Quote not found. Copy quote word for word from the source.' });
});

test('asks the agent to check an unknown official ID', async t => {
  assert.deepEqual(await post(await project(t), { juridique: 'LEGIARTI000000000001' }), { error: 'No official text was found for this legal_id. Check the ID.' });
});

test('reports unchanged only when the saved source is identical', async t => {
  const root = await project(t);
  await writeFile(path.join(root, 'file.txt'), 'quote');
  for (const unchanged of [false, true]) {
    const { resultat } = await post(root, { piece: 'file.txt' }) as { resultat: { unchanged: boolean; source: { reference: string }; sources: unknown[] } };
    assert.equal(resultat.unchanged, unchanged);
    assert.equal(resultat.source.reference, 'file.txt');
    assert.equal(resultat.sources.length, 1);
  }
});

test('English results distinguish a date replacement from a repeat on the same note', async t => {
  const root = await project(t);
  const read = legalSource('Texte fictif.', { from: '2016-10-01', to: '2025-01-01' });
  const link = { note: 1, legal_id: 'LEGIARTI000000000001', quote: 'Texte fictif', date: '2010-01-01' };
  const updated = { ...link, date: '2020-01-01' };
  const results = await linkDocxNoteSources(root, 'acte.docx', [link, updated, updated], read, true, true);
  assert.deepEqual(results.map(item => [item.replaced, item.unchanged]), [[false, false], [true, false], [false, true]]);
  const [single] = await linkDocxNoteSources(root, 'acte.docx', [link], read, false, true);
  assert.equal(single.replaced, true);
});
