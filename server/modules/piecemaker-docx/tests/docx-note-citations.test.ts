import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import JSZip from 'jszip';

import { DocxNoteCitationError, readDocxNoteCitations, readDocxSourcesVersion, resolveDocxNoteSource, writeDocxNoteCitations } from '@/modules/piecemaker-docx/index.js';

const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

async function docx(note = 'texte fictif', id = 7, referenced = true) {
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:p>${referenced ? `<w:r><w:footnoteReference w:id="${id}"/></w:r>` : ''}</w:p></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}"><w:footnote w:id="${id}"><w:p><w:r><w:t>${note}</w:t></w:r></w:p></w:footnote></w:footnotes>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function project(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-note-citations-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, 'acte.docx'), await docx());
  return root;
}

function source(id: string, documentPath?: string, fingerprint = digest('source fictive')) {
  return {
    id, kind: 'text', reference: documentPath || 'SOURCE_FICTIVE_01', fingerprint, provenance: 'vérification fictive', completeness: 'complete',
    ...(documentPath ? { documentPath } : {}), quotes: [{ quote: 'source', start: 0, end: 6 }],
  };
}

test('stores one verified note link, resumes idempotently and preserves the native identifier', async (t) => {
  const root = await project(t);
  await writeFile(path.join(root, 'source.md'), 'source fictive');
  const evidence = source('source-1', 'source.md');

  const linked = await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [evidence]);
  const resumed = await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [evidence]);
  const read = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7);

  assert.equal(resumed.sources.length, 1);
  assert.equal(read.status, 'verified');
  assert.deepEqual(read.note, linked.note);
  assert.equal(read.sources[0].id, 'source-1');
});

test('serializes simultaneous links without losing either source', async (t) => {
  const root = await project(t);
  await Promise.all([
    writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1')]),
    writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-2')]),
  ]);

  const read = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7);
  assert.deepEqual(read.sources.map((entry) => entry.id).sort(), ['source-1', 'source-2']);
});

test('keeps citations for separate notes in the same document', async (t) => {
  const root = await project(t);
  const archive = await JSZip.loadAsync(await readFile(path.join(root, 'acte.docx')));
  const document = await archive.file('word/document.xml')!.async('string');
  const notes = await archive.file('word/footnotes.xml')!.async('string');
  archive.file('word/document.xml', document.replace('</w:body>', '<w:r><w:footnoteReference w:id="8"/></w:r></w:body>'));
  archive.file('word/footnotes.xml', notes.replace('</w:footnotes>', '<w:footnote w:id="8"><w:p><w:r><w:t>autre note</w:t></w:r></w:p></w:footnote></w:footnotes>'));
  await writeFile(path.join(root, 'acte.docx'), await archive.generateAsync({ type: 'nodebuffer' }));

  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-7')]);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 8, [source('source-8')]);
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7)).sources[0].id, 'source-7');
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 8)).sources[0].id, 'source-8');
});

test('preserves evidence after renumbering and marks changed or reused notes stale', async (t) => {
  const root = await project(t);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1')]);
  await writeFile(path.join(root, 'acte.docx'), await docx('texte fictif', 8));
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 8)).status, 'verified');
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 8, [source('source-2')]);
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 8)).sources.length, 2);

  await writeFile(path.join(root, 'acte.docx'), await docx('texte modifié', 8));
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 8)).status, 'stale');

  await writeFile(path.join(root, 'acte.docx'), await docx('texte modifié', 7));
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7)).status, 'stale');
  await writeFile(path.join(root, 'acte.docx'), await docx('texte modifié', 7, false));
  const resolved = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, 'source-1');
  assert.deepEqual(resolved, { kind: 'unavailable', message: 'La note a changé depuis sa liaison.' });
});

test('keeps links separate for identical notes even if only one is linked', async (t) => {
  const root = await project(t);
  const archive = await JSZip.loadAsync(await readFile(path.join(root, 'acte.docx')));
  const document = await archive.file('word/document.xml')!.async('string');
  const notes = await archive.file('word/footnotes.xml')!.async('string');
  archive.file('word/document.xml', document.replace('</w:body>', '<w:r><w:footnoteReference w:id="8"/></w:r></w:body>'));
  archive.file('word/footnotes.xml', notes.replace('</w:footnotes>', '<w:footnote w:id="8"><w:p><w:r><w:t>texte fictif</w:t></w:r></w:p></w:footnote></w:footnotes>'));
  await writeFile(path.join(root, 'acte.docx'), await archive.generateAsync({ type: 'nodebuffer' }));

  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-7')]);
  assert.deepEqual((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 8)).sources, []);
  assert.equal((await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 8, 'source-7')).kind, 'unavailable');
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 8, [source('source-8')]);

  const first = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7);
  const second = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 8);
  assert.equal(first.status, 'ambiguous');
  assert.equal(second.status, 'ambiguous');
  assert.deepEqual(first.sources.map((entry) => entry.id), ['source-7']);
  assert.deepEqual(second.sources.map((entry) => entry.id), ['source-8']);
});

test('returns zero without a note registry and its mtime after a link', async (t) => {
  const root = await project(t);
  assert.equal(await readDocxSourcesVersion(root, 'acte.docx'), 0);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1')]);
  assert.ok((await readDocxSourcesVersion(root, 'acte.docx')) > 0);
});

test('rejects document and source paths outside the project, including symlinks', async (t) => {
  const root = await project(t);
  const outside = await mkdtemp(path.join(os.tmpdir(), 'pm-note-outside-'));
  t.after(() => rm(outside, { recursive: true, force: true }));
  const outsideDoc = path.join(outside, 'outside.docx');
  const outsideSource = path.join(outside, 'outside.md');
  await writeFile(outsideDoc, await docx());
  await writeFile(outsideSource, 'source fictive');
  await symlink(outsideDoc, path.join(root, 'lien.docx'));
  await symlink(outsideSource, path.join(root, 'source-link.md'));

  await assert.rejects(readDocxNoteCitations(root, '../outside.docx', 'footnote', 7), (error) => error instanceof DocxNoteCitationError && error.status === 403);
  await assert.rejects(readDocxNoteCitations(root, 'lien.docx', 'footnote', 7), (error) => error instanceof DocxNoteCitationError && error.status === 403);
  await assert.rejects(writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1', 'source-link.md')]), (error) => error instanceof DocxNoteCitationError && error.status === 403);
});

test('rejects stale source evidence and allows a clean retry without a duplicate', async (t) => {
  const root = await project(t);
  const sourceFile = path.join(root, 'source.md');
  await writeFile(sourceFile, 'texte différent');
  await assert.rejects(writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1', 'source.md')]), (error) => error instanceof DocxNoteCitationError && error.status === 409);
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7)).status, 'ordinary');
  await writeFile(sourceFile, 'source fictive');
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1', 'source.md')]);
  assert.equal((await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7)).sources.length, 1);
});

test('does not expose source paths outside the project after the stored source is replaced', async (t) => {
  const root = await project(t);
  const sourcePath = path.join(root, 'source.md');
  const outside = path.join(root, '..', `${path.basename(root)}-outside.md`);
  await writeFile(sourcePath, 'source fictive');
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [source('source-1', 'source.md')]);
  await rm(sourcePath);
  await writeFile(outside, 'source fictive');
  await symlink(outside, sourcePath);

  const listed = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7);
  assert.equal(listed.status, 'verified');
  assert.equal((await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, 'source-1')).kind, 'unavailable');
  await rm(outside, { force: true });
});

test('composes a verified piece source from the note registry', async (t) => {
  const root = await project(t);
  await writeFile(path.join(root, 'source.txt'), 'Début. Passage fictif. Fin.');
  const fingerprint = digest('Début. Passage fictif. Fin.');
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [{
    ...source('source-piece', 'source.txt', fingerprint),
    quotes: [{ quote: 'Passage fictif', start: 7, end: 21 }],
  }]);

  const resolved = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, 'source-piece');

  assert.equal(resolved.kind, 'piece');
  assert.equal(resolved.result.status, 'verified');
  assert.equal(resolved.result.excerpt, 'Début. Passage fictif. Fin.');
});

test('composes the saved full legal copy and flags a missing copy', async (t) => {
  const root = await project(t);
  const text = 'Texte officiel fictif, passage vérifié.';
  const legal = {
    id: 'source-legal', kind: 'article', reference: 'LEGIARTI000000000001', title: 'Article fictif',
    fingerprint: digest(text), provenance: 'Réponse officielle fictive', completeness: 'complete', text,
    quotes: [{ quote: 'passage vérifié', start: 25, end: 40 }],
  };
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [legal]);

  const listed = await readDocxNoteCitations(root, 'acte.docx', 'footnote', 7);
  const resolved = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, 'source-legal');
  const unavailable = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, 'absent');

  assert.equal('text' in listed.sources[0], false);
  assert.equal(resolved.kind, 'legal');
  assert.equal(resolved.result.status, 'verified');
  assert.equal(resolved.result.text, text);
  assert.deepEqual(unavailable, { kind: 'unavailable', message: 'Source citée indisponible.' });
});

test('composes the selected XLSX sheet and cell from the note registry', async (t) => {
  const root = await project(t);
  const workbook = new JSZip();
  workbook.file('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Alpha" sheetId="1" r:id="rId1"/></sheets></workbook>');
  workbook.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  workbook.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="2"><c r="B2" t="inlineStr"><is><t>texte fictif</t></is></c></row></sheetData></worksheet>');
  const workbookBytes = await workbook.generateAsync({ type: 'nodebuffer' });
  const fingerprint = digest(workbookBytes);
  await writeFile(path.join(root, 'tableau-fictif.xlsx'), workbookBytes);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [{
    id: 'source-xlsx', kind: 'xlsx', reference: 'tableau-fictif.xlsx', documentPath: 'tableau-fictif.xlsx',
    fingerprint, provenance: 'Classeur fictif', completeness: 'complete',
    quotes: [{ quote: 'texte fictif', start: 0, end: 12, sheet: 'Alpha', cell: 'B2' }],
  }]);

  const resolved = await resolveDocxNoteSource(root, 'acte.docx', 'footnote', 7, 'source-xlsx');

  assert.equal(resolved.kind, 'spreadsheet');
  assert.equal(resolved.result.status, 'verified');
  assert.equal(resolved.result.sheet, 'Alpha');
  assert.equal(resolved.result.cells[0].value, 'texte fictif');
});

test('rejects a note registry redirected outside the project', async (t) => {
  const root = await project(t);
  const outside = path.join(root, '..', `${path.basename(root)}-registry`);
  const registry = path.join(root, '.piecemaker', 'docx-note-citations');
  t.after(() => rm(outside, { recursive: true, force: true }));
  const outsideDocument = path.join(outside, digest('acte.docx'));
  await mkdir(outsideDocument, { recursive: true });
  await writeFile(path.join(outsideDocument, 'sources.json'), '{}');
  await mkdir(path.dirname(registry), { recursive: true });
  await symlink(outside, registry);

  await assert.rejects(readDocxNoteCitations(root, 'acte.docx', 'footnote', 7), { status: 500 });
});
