import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import JSZip from 'jszip';

import { DocxDocumentConflictError, readDocxDocumentVersion } from '@/modules/piecemaker-docx/index.js';

import { resolveTrackedChange } from '../mike/docxTrackedChanges.js';
import { readDocxReview, readDocxSnapshot, runDocxReview, saveDocxViewerDocument } from '../docx-review.service.js';

test('les choix de commentaires gardent les séries et les sélections après réouverture', async (context) => {
  const project = await mkdtemp(path.join(os.tmpdir(), 'docx-comment-choices-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  const zip = new JSZip();
  zip.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Texte source.</w:t></w:r></w:p></w:body></w:document>');
  const source = await zip.generateAsync({ type: 'nodebuffer' });
  const file = path.join(project, 'document.docx');
  await writeFile(file, source);
  const initialVersion = await readDocxDocumentVersion(file);
  await saveDocxViewerDocument(project, 'document.docx', source, initialVersion);
  const historyDirectory = path.join(project, '.piecemaker', 'word', (await readdir(path.join(project, '.piecemaker', 'word')))[0]);
  await assert.rejects(readFile(path.join(historyDirectory, 'review.json')), { code: 'ENOENT' });
  const proposal = await runDocxReview(project, 'document.docx', { action: 'edit', edits: [
    { find: 'source', replace: 'edited', context_before: 'Texte ', context_after: '.' },
  ] });
  const reviewedBytes = await readFile(file);
  const annotation = proposal.annotations[0];
  const acceptedBytes = (await resolveTrackedChange(reviewedBytes, [annotation.del_w_id, annotation.ins_w_id].filter((id): id is string => Boolean(id)), 'accept')).bytes;
  const firstVersion = await readDocxDocumentVersion(file);
  const firstEdit = await saveDocxViewerDocument(project, 'document.docx', reviewedBytes, firstVersion, [
    { type: 'add-options', commentId: 7, original: 'A', options: [{ id: '0', text: 'B' }] },
    { type: 'select', commentId: 7, optionId: '0' },
  ]);
  assert.equal(firstEdit.choices[7].selected, '0');
  assert.equal(firstEdit.choices[7].history.length, 1);
  const secondVersion = await readDocxDocumentVersion(file);
  const secondEdit = await saveDocxViewerDocument(project, 'document.docx', acceptedBytes, secondVersion, [
    { type: 'add-options', commentId: 7, original: 'A', options: [{ id: '1', text: 'C' }] },
    { type: 'select', commentId: 7, optionId: null },
  ]);
  const reopened = await readDocxReview(project, 'document.docx');
  assert.equal(reopened.choices[7].selected, null);
  assert.deepEqual(reopened.choices[7].options.map(({ id, text }) => ({ id, text })), [{ id: '0', text: 'B' }, { id: '1', text: 'C' }]);
  assert.notEqual(reopened.choices[7].options[0].seriesId, reopened.choices[7].options[1].seriesId);
  assert.deepEqual(reopened.choices[7].history.map(({ optionId }) => optionId), ['0', null]);
  assert.equal(reopened.annotations[0].status, 'accepted');
  assert.deepEqual(await readDocxSnapshot(project, 'document.docx', secondEdit.current_version_id!), await readFile(file));
  await assert.rejects(saveDocxViewerDocument(project, 'document.docx', source, firstVersion, []), DocxDocumentConflictError);
});
