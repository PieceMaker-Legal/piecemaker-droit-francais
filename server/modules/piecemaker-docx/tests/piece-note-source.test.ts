import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';

import { resolvePieceNoteSource } from '@/modules/piecemaker-docx/index.js';

async function project(t: import('node:test').TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-piece-note-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test('confirms exact text, reports duplicate passages as ambiguous, and uses context', async (t) => {
  const root = await project(t);
  await writeFile(path.join(root, 'source.md'), 'Avant passage fictif après. Autre passage fictif fin.');

  const ambiguous = await resolvePieceNoteSource({ project: root, reference: 'source.md', quote: 'passage fictif' });
  assert.equal(ambiguous.status, 'ambiguous');
  assert.equal(ambiguous.locations.length, 2);

  const resolved = await resolvePieceNoteSource({ project: root, reference: 'source.md', quote: 'passage fictif', context: 'Autre passage' });
  assert.equal(resolved.status, 'verified');
  assert.equal(resolved.locations[0].start, 34);
  assert.equal(resolved.source.documentPath, 'source.md');
});

test('locates an exact quote in a DOCX table cell', async (t) => {
  const root = await project(t);
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:tbl><w:tr><w:tc><w:p><w:r><w:t>cellule fictive</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>autre</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>`);
  await writeFile(path.join(root, 'source.docx'), await zip.generateAsync({ type: 'nodebuffer' }));

  const result = await resolvePieceNoteSource({ project: root, reference: 'source.docx', quote: 'cellule fictive' });
  assert.equal(result.status, 'verified');
  assert.equal(result.locations[0].cell, '0:0');
});

test('locates an exact quote on the physical PDF page', async (t) => {
  const root = await project(t);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage();
  page.drawText('citation pdf fictive', { font: await pdf.embedFont(StandardFonts.Helvetica) });
  await writeFile(path.join(root, 'source.pdf'), await pdf.save());

  const result = await resolvePieceNoteSource({ project: root, reference: 'source.pdf', quote: 'citation pdf fictive' });
  assert.equal(result.status, 'verified');
  assert.equal(result.locations[0].page, 1);
});

test('rejects a resolved source outside the project', async (t) => {
  const root = await project(t);
  const outside = path.join(root, '..', `${path.basename(root)}-outside.md`);
  t.after(() => rm(outside, { force: true }));
  await writeFile(outside, 'passage fictif');

  await assert.rejects(resolvePieceNoteSource({ project: root, reference: outside, quote: 'passage fictif' }));
});
