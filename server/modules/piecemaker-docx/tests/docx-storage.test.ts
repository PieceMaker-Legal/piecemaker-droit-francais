import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import JSZip from 'jszip';

import { DocxDocumentConflictError, locateDocxDocument, readDocxDocumentVersion, readDocxNoteCitations, readDocxReview, readDocxSnapshot, runDocxReview, saveDocxDocument, saveDocxViewerDocument, writeDocxNoteCitations } from '@/modules/piecemaker-docx/index.js';

import { docxFileIdentity } from '../docx-document-identity.store.js';
import { noteFingerprints } from '../docx-note-citations.service.js';

async function docx(text: string, withFootnote = false) {
  const zip = new JSZip();
  zip.file('word/document.xml', `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r>${withFootnote ? '<w:r><w:footnoteReference w:id="1"/></w:r>' : ''}</w:p></w:body></w:document>`);
  if (withFootnote) zip.file('word/footnotes.xml', '<w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:footnote w:id="1"><w:p><w:r><w:t>Note fictive.</w:t></w:r></w:p></w:footnote></w:footnotes>');
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function projectFixture(context: { after(callback: () => Promise<unknown>): void }) {
  const project = await mkdtemp(path.join(os.tmpdir(), 'pm-docx-storage-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  return project;
}

test('un renommage conserve les révisions et les sources du même fichier', async (context) => {
  const project = await projectFixture(context);
  const source = await docx('Texte source.', true);
  const file = path.join(project, 'acte.docx');
  await writeFile(file, source);
  const fingerprint = (await noteFingerprints(await JSZip.loadAsync(source), ['footnote'])).get('footnote:1');
  assert.ok(fingerprint);
  const linked = await writeDocxNoteCitations(project, 'acte.docx', 'footnote', 1, [{
    id: 'source-fictive', kind: 'document', reference: 'piece-fictive.docx', fingerprint: 'a'.repeat(64),
    provenance: 'essai local', completeness: 'complete', quotes: [{ quote: 'passage fictif', start: 0, end: 14 }],
  }], fingerprint);
  assert.equal(linked.status, 'verified');
  const review = await runDocxReview(project, 'acte.docx', { action: 'edit', edits: [
    { find: 'source', replace: 'modifié', context_before: 'Texte ', context_after: '.' },
  ] });
  const identity = await locateDocxDocument(project, 'acte.docx');
  const renamed = path.join(project, 'dossier', 'acte-renomme.docx');
  await mkdir(path.dirname(renamed));
  await rename(file, renamed);

  const moved = await locateDocxDocument(project, renamed);
  const reopened = await readDocxReview(project, renamed);

  assert.equal(moved.documentId, identity.documentId);
  assert.equal(reopened.current_version_id, review.current_version_id);
  assert.equal(reopened.annotations.length, 1);
  assert.deepEqual(await readDocxSnapshot(project, renamed, review.versions[0].id), source);
  const linkedAfterRename = await readDocxNoteCitations(project, renamed, 'footnote', 1);
  assert.equal(linkedAfterRename.status, 'verified');
  assert.equal(linkedAfterRename.sources[0].id, 'source-fictive');
});

test('une copie et un remplacement par saveDocxDocument ne reprennent pas le registre', async (context) => {
  const project = await projectFixture(context);
  const file = path.join(project, 'acte.docx');
  await writeFile(file, await docx('Texte source.'));
  await runDocxReview(project, 'acte.docx', { action: 'edit', edits: [
    { find: 'source', replace: 'modifié', context_before: 'Texte ', context_after: '.' },
  ] });
  const original = await locateDocxDocument(project, file);
  const copy = path.join(project, 'copie.docx');
  await copyFile(file, copy);
  const copied = await locateDocxDocument(project, copy);
  assert.notEqual(copied.documentId, original.documentId);
  assert.equal((await readDocxReview(project, copy)).versions.length, 0);

  await saveDocxDocument(file, await docx('Document remplacé.'));
  const replaced = await locateDocxDocument(project, file);
  assert.notEqual(replaced.documentId, original.documentId);
  assert.equal((await readDocxReview(project, file)).versions.length, 0);
});

test('les registres historiques word et citations migrent après vérification', async (context) => {
  const project = await projectFixture(context);
  const relativeFile = 'acte.docx';
  const file = path.join(project, relativeFile);
  const bytes = await docx('Texte fictif.', true);
  await writeFile(file, bytes);
  const key = createHash('sha256').update(relativeFile).digest('hex');
  const oldWord = path.join(project, '.piecemaker', 'word', key);
  const oldSources = path.join(project, '.piecemaker', 'docx-note-citations', key);
  await mkdir(oldWord, { recursive: true });
  await mkdir(oldSources, { recursive: true });
  const versionId = randomUUID();
  const hash = createHash('sha256').update(bytes).digest('hex');
  const review = {
    sha256: hash,
    current_version_id: versionId,
    versions: [{ id: versionId, version_number: 1, created_at: new Date().toISOString(), source: 'upload' }],
    annotations: [],
    choices: {},
  };
  await writeFile(path.join(oldWord, 'review.json'), JSON.stringify(review));
  await writeFile(path.join(oldWord, `${versionId}.docx`), bytes);
  const fingerprint = (await noteFingerprints(await JSZip.loadAsync(bytes), ['footnote'])).get('footnote:1');
  assert.ok(fingerprint);
  const sourcesRecord = {
    version: 1,
    documentPath: relativeFile,
    notes: [{ note: { part: 'body', type: 'footnote', id: 1, fingerprint }, ids: [1], sources: [{
      id: 'source-fictive', kind: 'document', reference: 'piece-fictive.docx', title: 'Pièce fictive',
      fingerprint: 'a'.repeat(64), provenance: 'essai local', completeness: 'complete',
      quotes: [{ quote: 'passage fictif', start: 0, end: 14 }],
    }] }],
  };
  const sourceRecordPath = path.join(oldSources, 'sources.json');
  await writeFile(sourceRecordPath, JSON.stringify(sourcesRecord));
  await utimes(sourceRecordPath, new Date(Date.now() + 2000), new Date(Date.now() + 2000));

  const migrated = await readDocxReview(project, relativeFile);
  const citation = await readDocxNoteCitations(project, relativeFile, 'footnote', 1);

  assert.equal(migrated.current_version_id, versionId);
  assert.deepEqual(await readDocxSnapshot(project, relativeFile, versionId), bytes);
  assert.equal(citation.status, 'verified');
  assert.equal(citation.sources[0].id, 'source-fictive');
  await rename(file, path.join(project, 'renomme.docx'));
  await locateDocxDocument(project, 'renomme.docx', { register: true });
  await writeFile(file, bytes);
  assert.equal((await readDocxReview(project, relativeFile)).current_version_id, null);
  assert.equal((await readDocxNoteCitations(project, relativeFile, 'footnote', 1)).status, 'ordinary');
});

test('un conflit ne laisse pas de journal bloquant et la lecture reprend', async (context) => {
  const project = await projectFixture(context);
  const file = path.join(project, 'acte.docx');
  await writeFile(file, await docx('Texte courant.'));
  const staleVersion = await readDocxDocumentVersion(file);
  const before = await readFile(file);
  await utimes(file, new Date(), new Date(Date.now() + 3000));

  await assert.rejects(saveDocxViewerDocument(project, 'acte.docx', before, staleVersion), DocxDocumentConflictError);

  const reopened = await readDocxReview(project, 'acte.docx');
  const journals = await readdir(path.join(project, '.piecemaker', 'word', 'transactions'));
  assert.equal(reopened.versions.length, 0);
  assert.deepEqual(await readFile(file), before);
  assert.deepEqual(journals, []);
});

test('une ouverture reprend une transaction interrompue après le remplacement du DOCX', async (context) => {
  const project = await projectFixture(context);
  const relativeFile = 'acte.docx';
  const file = path.join(project, relativeFile);
  await writeFile(file, await docx('Ancien texte.'));
  const target = await locateDocxDocument(project, relativeFile, { register: true });
  await mkdir(target.directory, { recursive: true });
  const bytes = await docx('Nouveau texte.');
  const transactionId = randomUUID();
  const versionId = randomUUID();
  const stagedDocument = path.join(project, `.pm-docx-${transactionId}-acte.docx.tmp`);
  const stagedReview = path.join(target.directory, `.pm-docx-${transactionId}-review.json.tmp`);
  const stagedSnapshot = path.join(target.directory, `.pm-docx-${transactionId}-${versionId}.docx.tmp`);
  await writeFile(stagedDocument, bytes);
  const identity = docxFileIdentity(await stat(stagedDocument));
  const review = {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    current_version_id: versionId,
    versions: [{ id: versionId, version_number: 1, created_at: new Date().toISOString(), source: 'upload' }],
    annotations: [],
    choices: {},
  };
  await writeFile(stagedReview, JSON.stringify(review));
  await writeFile(stagedSnapshot, bytes);
  const transactionDirectory = path.join(project, '.piecemaker', 'word', 'transactions');
  await mkdir(transactionDirectory, { recursive: true });
  await writeFile(path.join(transactionDirectory, `${transactionId}.json`), JSON.stringify({
    documentId: target.documentId,
    relativeFile,
    identity,
    files: [
      { name: 'review.json', digest: createHash('sha256').update(JSON.stringify(review)).digest('hex') },
      { name: `${versionId}.docx`, digest: createHash('sha256').update(bytes).digest('hex') },
    ],
  }));
  await rename(stagedDocument, file);

  const reopened = await readDocxReview(project, relativeFile);

  assert.equal(reopened.current_version_id, versionId);
  assert.equal(reopened.sha256, review.sha256);
  assert.deepEqual(await readDocxSnapshot(project, relativeFile, versionId), bytes);
  assert.deepEqual(await readdir(transactionDirectory), []);
});

test('une révision déplacée dans les pièces exige un accord avant la décision', async (context) => {
  const project = await projectFixture(context);
  const file = path.join(project, 'acte.docx');
  await writeFile(file, await docx('Texte source.'));
  const review = await runDocxReview(project, file, { action: 'edit', edits: [
    { find: 'source', replace: 'modifié', context_before: 'Texte ', context_after: '.' },
  ] });
  const received = path.join(project, 'Pièces', 'acte.docx');
  await mkdir(path.dirname(received));
  await rename(file, received);
  const decision = { action: 'accept', edit_id: review.annotations[0].edit_id };
  await assert.rejects(runDocxReview(project, received, decision), { status: 403 });
  const result = await runDocxReview(project, received, { ...decision, editOriginal: true });
  assert.equal(result.annotations[0].status, 'accepted');
});
