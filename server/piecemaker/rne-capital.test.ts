import assert from 'node:assert/strict';
import test from 'node:test';
import { PDFDocument } from 'pdf-lib';

import { readRneCapital } from './rne-capital.js';

test('le capital du RNE exige la date de situation et le SIREN du siège', async (context) => {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText('Société Exemple à la date du 1er août 2026\nSIREN (siège) : 123 456 789\nCapital social : 10 500,50 EUR', { size: 12, x: 30, y: 700 });
  const bytes = Buffer.from(await pdf.save());
  context.mock.method(globalThis, 'fetch', async () => new Response(bytes, { headers: { 'Content-Type': 'application/pdf' } }));
  const rne = await readRneCapital('123456789');
  assert.equal(rne?.capital, '10 500,50 EUR');
  assert.equal(rne?.date, '2026-08-01');
  assert.equal(await readRneCapital('987654321'), null);
});
