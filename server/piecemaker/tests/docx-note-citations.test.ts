import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import express from 'express';
import JSZip from 'jszip';

import { writeDocxNoteCitations } from '@/modules/piecemaker-docx/index.js';
import { createDocxNoteCitationsLocalRouter, createDocxNoteCitationsRouter } from '@/piecemaker/docx-note-citations.js';

test('reads by dossier and document without a chat session token', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-note-route-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:footnoteReference w:id="7"/></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}"><w:footnote w:id="7"><w:p><w:r><w:t>texte fictif</w:t></w:r></w:p></w:footnote></w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  const sourceText = 'Début. Passage fictif. Fin.';
  await writeFile(path.join(root, 'source.txt'), sourceText);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 7, [{
    id: 'source-fictive', kind: 'text', reference: 'source.txt', documentPath: 'source.txt',
    fingerprint: createHash('sha256').update(sourceText).digest('hex'), provenance: 'Pièce fictive', completeness: 'complete',
    quotes: [{ quote: 'Passage fictif', start: 7, end: 21 }],
  }]);

  const app = express();
  app.use(createDocxNoteCitationsRouter({ getProjectPathById: (id) => id === 'project-fictif' ? root : null }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === 'object');

  const response = await fetch(`http://127.0.0.1:${address.port}/docx-note-citations?projectId=project-fictif&path=acte.docx&type=footnote&id=7`);
  assert.equal(response.status, 200);
  const citation = await response.json() as { status: string; sources: Array<{ id: string }> };
  assert.equal(citation.status, 'verified');
  assert.equal(citation.sources[0].id, 'source-fictive');
  const source = await fetch(`http://127.0.0.1:${address.port}/docx-note-citations?projectId=project-fictif&path=acte.docx&type=footnote&id=7&sourceId=source-fictive`);
  assert.equal(source.status, 200);
  const resolved = await source.json() as { kind: string; result: { status: string; excerpt: string } };
  assert.equal(resolved.kind, 'piece');
  assert.equal(resolved.result.status, 'verified');
  assert.equal(resolved.result.excerpt, sourceText);
  const denied = await fetch(`http://127.0.0.1:${address.port}/docx-note-citations?projectId=autre&id=7&type=footnote&path=acte.docx`);
  assert.equal(denied.status, 404);
});

test('links a displayed note number to a verbatim piece quote through the local route', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-note-link-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:p><w:r><w:footnoteReference w:id="4"/></w:r><w:r><w:footnoteReference w:id="9"/></w:r></w:p></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}"><w:footnote w:id="4"><w:p><w:r><w:t>première note fictive</w:t></w:r></w:p></w:footnote><w:footnote w:id="9"><w:p><w:r><w:t>seconde note fictive</w:t></w:r></w:p></w:footnote></w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  await writeFile(path.join(root, 'contrat.txt'), 'Article 1. Jean Dupont livre la marchandise. Article 2. Société Exemple SAS paie.');

  let loopback = true;
  const app = express();
  app.use(createDocxNoteCitationsLocalRouter({ getProjectPath: (folder) => folder === root ? { project_path: root } : null }, () => loopback));
  app.use(createDocxNoteCitationsRouter({ getProjectPathById: (id) => id === 'project-fictif' ? root : null }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const post = (body: Record<string, unknown>) => fetch(`http://127.0.0.1:${address.port}/docx-note-citations`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  const linked = await post({ folder: root, document: 'acte.docx', note: 2, piece: 'contrat.txt', extrait: 'Société Exemple SAS paie' });
  assert.equal(linked.status, 200);
  const { resultat } = await linked.json() as { resultat: { status: string; note: { id: number } } };
  assert.equal(resultat.status, 'verified');
  assert.equal(resultat.note.id, 9);
  const read = await fetch(`http://127.0.0.1:${address.port}/docx-note-citations?projectId=project-fictif&path=acte.docx&type=footnote&id=9`);
  const citation = await read.json() as { status: string; sources: Array<{ documentPath: string }> };
  assert.equal(citation.status, 'verified');
  assert.equal(citation.sources[0].documentPath, 'contrat.txt');

  assert.equal((await post({ folder: root, document: 'acte.docx', note: 3, piece: 'contrat.txt', extrait: 'Jean Dupont' })).status, 404);
  assert.equal((await post({ folder: root, document: 'acte.docx', note: 1, piece: 'contrat.txt', extrait: 'phrase absente du contrat' })).status, 422);
  assert.equal((await post({ folder: root, document: '../ailleurs.docx', note: 1, piece: 'contrat.txt', extrait: 'Jean Dupont' })).status, 403);
  loopback = false;
  assert.equal((await post({ folder: root, document: 'acte.docx', note: 1, piece: 'contrat.txt', extrait: 'Jean Dupont' })).status, 403);
});
