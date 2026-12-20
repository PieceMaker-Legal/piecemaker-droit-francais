import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { DocxCommentChoice, DocxCommentChoiceCommand, DocxEdit, DocxEditAnnotation, DocxReview } from '../../../shared/piecemaker/docx-review.js';

import { DocxDocumentConflictError, readDocxDocumentVersion, commitDocxState } from './docx-document.service.js';
import { isDocxOriginal, locateDocxDocument, DocxDocumentLocationError } from './docx-document-location.service.js';
import { applyTrackedEdits, extractDocxBodyText, extractTrackedChangeIds, resolveTrackedChange } from './mike/docxTrackedChanges.js';
import { withDocxReviewLock } from './docx-review-lock.js';

const operations = new Map<string, Promise<unknown>>();

export class DocxReviewError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

function sha256(bytes: Buffer) { return createHash('sha256').update(bytes).digest('hex'); }

async function location(project: string, filename: string, register = false) {
  try { return await locateDocxDocument(project, filename, { register }); }
  catch (error) {
    if (error instanceof DocxDocumentLocationError) throw new DocxReviewError(error.message, error.status);
    throw error;
  }
}

function freezeCurrentVersion(review: DocxReview, buffer: Buffer) {
  if (!review.versions.length) {
    const id = randomUUID();
    review.versions.push({ id, version_number: 1, created_at: new Date().toISOString(), source: 'upload' });
    return [{ id, buffer }];
  }
  return review.current_version_id ? [{ id: review.current_version_id, buffer }] : [];
}

async function readReview(metadata: string): Promise<DocxReview> {
  try {
    if (!(await lstat(metadata)).isFile()) throw new DocxReviewError('Historique Word invalide.');
    const review = JSON.parse(await readFile(metadata, 'utf8')) as DocxReview;
    review.choices ??= {};
    return review;
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { sha256: '', current_version_id: null, versions: [], annotations: [], choices: {} };
  }
}

async function saveReview(target: Awaited<ReturnType<typeof location>>, review: DocxReview) {
  await mkdir(target.directory, { recursive: true });
  if (!(await realpath(target.directory)).startsWith(target.root + path.sep)) throw new DocxReviewError('Historique hors du dossier.', 403);
  const temporary = `${target.metadata}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(review, null, 2));
  await rename(temporary, target.metadata);
}

export async function readDocxReview(project: string, filename: string): Promise<DocxReview> {
  const target = await location(project, filename);
  const review = await readReview(target.metadata);
  return { ...review, sha256: sha256(await readFile(target.file)) };
}

export async function recordDocxCreation(project: string, filename: string) {
  const target = await location(project, filename, true);
  await withDocxReviewLock(target.directory, async () => {
    const review = await readReview(target.metadata);
    if (review.versions.length) return;
    const id = randomUUID();
    review.sha256 = sha256(await readFile(target.file));
    review.current_version_id = id;
    review.versions.push({ id, version_number: 1, created_at: new Date().toISOString(), source: 'upload' });
    await saveReview(target, review);
  });
}

export async function readDocxViewerChoices(target: Awaited<ReturnType<typeof location>>): Promise<Record<number, DocxCommentChoice>> {
  return (await readReview(target.metadata)).choices;
}

function applyChoiceCommands(choices: Record<number, DocxCommentChoice>, commands: DocxCommentChoiceCommand[]) {
  if (!Array.isArray(commands) || commands.length > 100) throw new DocxReviewError('Commandes de choix Word invalides.');
  for (const command of commands) {
    if (!command || !Number.isSafeInteger(command.commentId) || command.commentId < 0) throw new DocxReviewError('Identifiant de commentaire invalide.');
    let choice = choices[command.commentId];
    if (command.type === 'add-options') {
      if (typeof command.original !== 'string' || !Array.isArray(command.options) || !command.options.length || command.options.length > 100) throw new DocxReviewError('Options de commentaire invalides.');
      if (choice && choice.original !== command.original) throw new DocxDocumentConflictError('Le texte d’origine du commentaire a changé.');
      if (!choice) {
        choice = { commentId: command.commentId, original: command.original, options: [], selected: null, history: [] };
        choices[command.commentId] = choice;
      }
      const seriesId = randomUUID();
      const createdAt = new Date().toISOString();
      const ids = new Set(choice.options.map((option) => option.id));
      const options = command.options.map((option) => {
        if (!option || typeof option.id !== 'string' || !option.id || typeof option.text !== 'string' || !option.text || option.text === choice.original || option.text.length > 10000 || ids.has(option.id)) throw new DocxReviewError('Option de commentaire invalide.');
        ids.add(option.id);
        return { id: option.id, text: option.text, seriesId, createdAt };
      });
      choice.options.push(...options);
    } else if (command.type === 'select') {
      if (!choice || (command.optionId !== null && (typeof command.optionId !== 'string' || !choice.options.some((option) => option.id === command.optionId)))) throw new DocxDocumentConflictError('Option de commentaire introuvable.');
      if (choice.selected !== command.optionId) {
        choice.selected = command.optionId;
        choice.history.push({ optionId: command.optionId, at: new Date().toISOString() });
      }
    } else throw new DocxReviewError('Commande de choix Word inconnue.');
  }
}

async function updateNativeAnnotationStatuses(review: DocxReview, buffer: Buffer) {
  if (!review.annotations.some((annotation) => annotation.status === 'pending')) return;
  const ids = new Set((await extractTrackedChangeIds(buffer)).map((revision) => `${revision.kind}:${revision.w_id}`));
  const text = await extractDocxBodyText(buffer);
  for (const annotation of review.annotations) {
    if (annotation.status !== 'pending') continue;
    const revisionIds = [annotation.del_w_id && `del:${annotation.del_w_id}`, annotation.ins_w_id && `ins:${annotation.ins_w_id}`].filter((id): id is string => Boolean(id));
    if (!revisionIds.length || revisionIds.some((id) => ids.has(id))) continue;
    const inserted = `${annotation.context_before}${annotation.inserted_text}${annotation.context_after}`;
    const deleted = `${annotation.context_before}${annotation.deleted_text}${annotation.context_after}`;
    if (inserted === deleted) continue;
    const occurrences = (value: string) => value ? text.split(value).length - 1 : 0;
    const insertedCount = occurrences(inserted);
    const deletedCount = occurrences(deleted);
    if (insertedCount === 1 && deletedCount === 0) annotation.status = 'accepted';
    else if (deletedCount === 1 && insertedCount === 0) annotation.status = 'rejected';
  }
}

export async function saveDocxViewerDocument(project: string, filename: string, buffer: Buffer, expectedVersion: number, commands: DocxCommentChoiceCommand[] = [], editOriginal = false) {
  const target = await location(project, filename, true);
  if (!editOriginal && isDocxOriginal(target)) throw new DocxReviewError('Autorisez la modification de la pièce originale.', 403);
  return withDocxReviewLock(target.directory, async () => {
    if (!(await realpath(target.directory)).startsWith(target.root + path.sep)) throw new DocxReviewError('Historique hors du dossier.', 403);
    const review = await readReview(target.metadata);
    applyChoiceCommands(review.choices, commands);
    await updateNativeAnnotationStatuses(review, buffer);
    const hasReview = review.versions.length || review.annotations.length || Object.keys(review.choices).length;
    const version = await commitDocxState(target, { buffer, expectedVersion, review: hasReview ? review : undefined });
    return { ...review, version };
  });
}

export async function readDocxSnapshot(project: string, filename: string, id: string): Promise<Buffer> {
  const target = await location(project, filename);
  const review = await readReview(target.metadata);
  if (!/^[a-f0-9-]{36}$/.test(id) || !review.versions.some((version) => version.id === id)) throw new DocxReviewError('Version introuvable.', 404);
  if (id === review.current_version_id) return readFile(target.file);
  const snapshot = path.join(target.directory, `${id}.docx`);
  if (!(await lstat(snapshot)).isFile()) throw new DocxReviewError('Version invalide.');
  return readFile(snapshot);
}

function editsFrom(input: unknown): DocxEdit[] {
  if (!Array.isArray(input) || !input.length || input.length > 1000) throw new DocxReviewError('Liste de modifications requise.');
  return input.map((entry) => {
    if (!entry || typeof entry !== 'object' || ['find', 'replace', 'context_before', 'context_after'].some((key) => typeof entry[key] !== 'string') || (entry.reason !== undefined && typeof entry.reason !== 'string')) throw new DocxReviewError('Modification Word invalide.');
    return { find: entry.find, replace: entry.replace, context_before: entry.context_before, context_after: entry.context_after, reason: entry.reason };
  });
}

export async function runDocxReview(project: string, filename: string, input: {
  action: string; edits?: unknown; author?: string; expected_sha256?: string; edit_id?: string; editOriginal?: boolean;
}) {
  const target = await location(project, filename, true);
  if (isDocxOriginal(target) && (input.editOriginal !== true || !['accept', 'reject'].includes(input.action))) throw new DocxReviewError('Créez une copie de travail de cette pièce avant de la modifier.', 403);
  const previous = operations.get(target.file) ?? Promise.resolve();
  const operation = previous.catch(() => {}).then(() => withDocxReviewLock(target.directory, async () => {
    const version = await readDocxDocumentVersion(target.file);
    const bytes = await readFile(target.file);
    const currentHash = sha256(bytes);
    const review = await readReview(target.metadata);
    if (input.expected_sha256 && input.expected_sha256 !== currentHash) throw new DocxDocumentConflictError('Le document a été modifié. Relisez sa version courante.');

    let output: Buffer;
    let snapshots: { id: string; buffer: Buffer }[] = [];
    let errors: { index: number; reason: string }[] = [];
    if (input.action === 'edit') {
      const edited = await applyTrackedEdits(bytes, editsFrom(input.edits), { author: input.author?.trim() || 'PieceMaker' });
      errors = edited.errors;
      if (!edited.changes.length) throw new DocxReviewError(errors[0]?.reason || 'Aucune modification applicable.');
      snapshots = freezeCurrentVersion(review, bytes);
      const next = { id: randomUUID(), version_number: review.versions.length + 1, created_at: new Date().toISOString(), source: 'assistant_edit' as const };
      review.versions.push(next);
      review.current_version_id = next.id;
      review.annotations.push(...edited.changes.map((change): DocxEditAnnotation => ({
        edit_id: randomUUID(), version_id: next.id, change_id: change.id,
        del_w_id: change.delId, ins_w_id: change.insId, deleted_text: change.deletedText, inserted_text: change.insertedText,
        context_before: change.contextBefore, context_after: change.contextAfter, reason: change.reason, status: 'pending',
      })));
      output = edited.bytes;
    } else if (input.action === 'accept' || input.action === 'reject') {
      const edit = review.annotations.find((entry) => entry.edit_id === input.edit_id);
      if (!edit) throw new DocxReviewError('Proposition introuvable.', 404);
      if (edit.status !== 'pending') return { ...review, sha256: currentHash, errors };
      const ids = [edit.del_w_id, edit.ins_w_id].filter((id): id is string => Boolean(id));
      const resolved = await resolveTrackedChange(bytes, ids, input.action);
      if (!resolved.found) throw new DocxDocumentConflictError('Cette révision ne figure plus dans le document.');
      output = resolved.bytes;
      edit.status = input.action === 'accept' ? 'accepted' : 'rejected';
    } else throw new DocxReviewError('Commande Word inconnue.');

    await commitDocxState(target, { buffer: output, review, snapshots, expectedVersion: version });
    return { ...review, errors };
  }));
  operations.set(target.file, operation);
  try { return await operation; }
  finally { if (operations.get(target.file) === operation) operations.delete(target.file); }
}

export type DirectDocxRevision = {
  id: string; kind: string; revisionId: string; blockId: string; text: string;
  author?: string; date?: string; group?: string;
};

export type DirectDocxReason = { pattern?: string; replacement?: string; at?: string; reason?: string };

export async function runDirectDocxReview<T>(project: string, filename: string, options: {
  inventory(file: string): Promise<DirectDocxRevision[]>;
  mutate(file: string): Promise<T>;
  reasons: DirectDocxReason[];
  decision?(entry: DirectDocxRevision): DocxEditAnnotation['status'] | undefined;
}) {
  const target = await location(project, filename, true);
  if (isDocxOriginal(target)) throw new DocxReviewError('Créez une copie de travail de cette pièce avant de la modifier.', 403);
  return withDocxReviewLock(target.directory, async () => {
    if (!(await realpath(target.directory)).startsWith(target.root + path.sep)) throw new DocxReviewError('Historique hors du dossier.', 403);
    const version = await readDocxDocumentVersion(target.file);
    const before = await readFile(target.file);
    const staging = path.join(target.directory, `${randomUUID()}.docx`);
    await writeFile(staging, before);
    try {
      const fingerprint = (entry: DirectDocxRevision) => JSON.stringify([entry.kind, entry.revisionId, entry.author, entry.date, entry.text]);
      const original = await options.inventory(staging);
      const previous = new Set(original.map(fingerprint));
      const result = await options.mutate(staging);
      const after = await readFile(staging);
      if (sha256(before) === sha256(after)) return result;
      const current = await options.inventory(staging);
      const revisions = current.filter((entry) => !previous.has(fingerprint(entry)));
      const groups = new Map<string, DirectDocxRevision[]>();
      for (const entry of revisions) {
        const key = entry.group ?? entry.id;
        groups.set(key, [...(groups.get(key) ?? []), entry]);
      }
      const review = await readReview(target.metadata);
      if (options.decision) {
        const remaining = new Set(current.map(fingerprint));
        for (const annotation of review.annotations) {
          if (annotation.status !== 'pending') continue;
          const entries = original.filter((entry) => (entry.kind === 'ins' && entry.revisionId === annotation.ins_w_id)
            || (entry.kind === 'del' && entry.revisionId === annotation.del_w_id));
          if (!entries.length || entries.some((entry) => remaining.has(fingerprint(entry)))) continue;
          const decisions = entries.map(options.decision);
          if (decisions[0] && decisions.every((value) => value === decisions[0])) annotation.status = decisions[0];
        }
      }
      await updateNativeAnnotationStatuses(review, after);
      const next = { id: randomUUID(), version_number: review.versions.length + (review.versions.length ? 1 : 2), created_at: new Date().toISOString(), source: 'assistant_edit' as const };
      const annotations: DocxEditAnnotation[] = [];
      for (const entries of groups.values()) {
        if (entries.some((entry) => !['ins', 'del'].includes(entry.kind) || !entry.text || !/^p\d+$|^t\d+[:]/.test(entry.blockId))) continue;
        const deleted = entries.filter((entry) => entry.kind === 'del');
        const inserted = entries.filter((entry) => entry.kind === 'ins');
        if (deleted.length > 1 || inserted.length > 1) continue;
        const deletedText = deleted[0]?.text ?? '';
        const insertedText = inserted[0]?.text ?? '';
        const reasons = options.reasons.filter((entry) => entry.pattern === deletedText && entry.replacement === insertedText && (!entry.at || entry.at === entries[0].blockId));
        annotations.push({ edit_id: randomUUID(), version_id: next.id, change_id: randomUUID(),
          del_w_id: deleted[0]?.revisionId, ins_w_id: inserted[0]?.revisionId,
          deleted_text: deletedText, inserted_text: insertedText, context_before: '', context_after: '',
          reason: reasons.length === 1 ? reasons[0].reason : undefined, status: 'pending' });
      }
      if (sha256(await readFile(target.file)) !== sha256(before)) throw new DocxDocumentConflictError('Le document a été modifié ailleurs. Relisez-le avant de reprendre.');
      const snapshots = freezeCurrentVersion(review, before);
      review.versions.push(next);
      review.current_version_id = next.id;
      review.annotations.push(...annotations);
      await commitDocxState(target, { buffer: after, expectedVersion: version, snapshots, review });
      return result;
    } finally { await rm(staging, { force: true }); }
  });
}
