import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import JSZip from 'jszip';

import { summarizeDocxSources, linkDocxNoteSources, readDocxNoteCitations, resolveDocxNoteSource } from '@/modules/piecemaker-docx/index.js';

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
