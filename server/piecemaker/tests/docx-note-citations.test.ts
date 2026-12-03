import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import express from 'express';
import JSZip from 'jszip';

import { createDocxNoteCitationsRouter } from '@/piecemaker/docx-note-citations.js';

test('reads by dossier and document without a chat session token', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-note-route-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:footnoteReference w:id="7"/></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}"><w:footnote w:id="7"><w:p><w:r><w:t>texte fictif</w:t></w:r></w:p></w:footnote></w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));

  const app = express();
  app.use(createDocxNoteCitationsRouter({ getProjectPathById: (id) => id === 'project-fictif' ? root : null }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === 'object');

  const response = await fetch(`http://127.0.0.1:${address.port}/docx-note-citations?projectId=project-fictif&path=acte.docx&type=footnote&id=7`);
  assert.equal(response.status, 200);
  assert.equal((await response.json() as { status: string }).status, 'ordinary');
  const denied = await fetch(`http://127.0.0.1:${address.port}/docx-note-citations?projectId=autre&id=7&type=footnote&path=acte.docx`);
  assert.equal(denied.status, 404);
});
