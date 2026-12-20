import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import JSZip from 'jszip';

import { resolveSpreadsheetNoteSource } from '@/modules/piecemaker-docx/index.js';

async function project(t: import('node:test').TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-spreadsheet-note-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  zip.file('xl/workbook.xml', `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="Alpha" sheetId="1" r:id="rId1"/><sheet name="Beta" sheetId="2" r:id="rId2"/></sheets></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>');
  zip.file('xl/sharedStrings.xml', `<sst xmlns="${main}"><si><t>texte fictif</t></si></sst>`);
  zip.file('xl/worksheets/sheet1.xml', `<worksheet xmlns="${main}"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><f>SUM(20,22)</f><v>42</v></c><c r="C1"><f>1+2</f></c></row></sheetData></worksheet>`);
  zip.file('xl/worksheets/sheet2.xml', `<worksheet xmlns="${main}"><sheetData><row r="1"><c r="A1"><v>9</v></c></row></sheetData></worksheet>`);
  await writeFile(path.join(root, 'tableau.xlsx'), await zip.generateAsync({ type: 'nodebuffer' }));
  return root;
}

test('reads independent same-address cells, formula caches, and a bounded range without changing the workbook', async (t) => {
  const root = await project(t);
  const file = path.join(root, 'tableau.xlsx');
  const before = createHash('sha256').update(await readFile(file)).digest('hex');

  const alpha = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'A1:B1' });
  const beta = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Beta', range: 'A1' });
  const formula = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'B1' });

  assert.equal(alpha.status, 'verified');
  assert.deepEqual(alpha.cells.map((cell) => cell.value), ['texte fictif', '42']);
  assert.equal(beta.cells[0].value, '9');
  assert.equal(formula.cells[0].formula, true);
  assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'), before);
});

test('reports an uncached formula and unavailable sheets explicitly', async (t) => {
  const root = await project(t);

  const formula = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'C1' });
  const missingCell = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'A2' });
  const missing = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'absente', range: 'A1' });

  assert.equal(formula.status, 'unavailable');
  assert.equal(formula.cells[0].value, null);
  assert.equal(missingCell.status, 'unavailable');
  assert.equal(missing.status, 'unavailable');
});

test('rejects invalid addresses, large ranges, and refuses a different file version', async (t) => {
  const root = await project(t);

  await assert.rejects(resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'A0' }));
  await assert.rejects(resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'A1:Z20' }));
  const stale = await resolveSpreadsheetNoteSource({ project: root, reference: 'tableau.xlsx', sheet: 'Alpha', range: 'A1', fingerprint: 'a'.repeat(64) });
  assert.equal(stale.status, 'stale');
  assert.equal(stale.cells.length, 0);
});
