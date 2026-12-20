import { createHash, randomUUID } from 'node:crypto';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import { recoverDocxTransactions } from './docx-document-state.service.js';
import { assertDocxDirectory, docxFileIdentity, findDocxDocument, migrateDocxRecords, registerDocxDocument } from './docx-document-identity.store.js';

export type DocxDocumentLocation = {
  root: string;
  file: string;
  relativeFile: string;
  documentId: string;
  fileIdentity: string;
  directory: string;
  metadata: string;
};

export class DocxDocumentLocationError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

function within(root: string, file: string) {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

async function resolvedFile(root: string, filename: string, allowMissing: boolean) {
  const unresolved = path.resolve(root, filename);
  if (!within(root, unresolved) || !unresolved.toLowerCase().endsWith('.docx')) throw new DocxDocumentLocationError('Document Word hors du dossier.', 403);
  try {
    const file = await realpath(unresolved);
    if (!within(root, file) || !file.toLowerCase().endsWith('.docx') || !(await stat(file)).isFile()) throw new DocxDocumentLocationError('Document Word hors du dossier.', 403);
    return file;
  } catch (error) {
    if (!allowMissing || (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    const parent = await realpath(path.dirname(unresolved));
    if (parent !== root && !within(root, parent)) throw new DocxDocumentLocationError('Document Word hors du dossier.', 403);
    return path.join(parent, path.basename(unresolved));
  }
}

export async function locateDocxDocument(project: string, filename: string, options: { allowMissing?: boolean; register?: boolean } = {}): Promise<DocxDocumentLocation> {
  const root = await realpath(project);
  const storage = path.join(root, '.piecemaker');
  await assertDocxDirectory(storage);
  await assertDocxDirectory(path.join(storage, 'word'));
  await recoverDocxTransactions(root);
  const candidate = filename.startsWith(root + path.sep) ? filename : path.relative(path.resolve(project), path.resolve(project, filename));
  const file = await resolvedFile(root, candidate, options.allowMissing ?? false);
  const relativeFile = path.relative(root, file);
  let identity = '';
  let documentId: string;
  try {
    const info = await stat(file);
    identity = docxFileIdentity(info);
    const existing = await findDocxDocument(root, identity);
    documentId = existing?.id ?? await migrateDocxRecords(root, relativeFile, identity, info.birthtimeMs) ?? (options.register ? randomUUID() : createHash('sha256').update(identity).digest('hex'));
    if (options.register && (!existing || existing.relativeFile !== relativeFile)) documentId = await registerDocxDocument(root, documentId, identity, relativeFile);
  } catch (error) {
    if (!options.allowMissing || (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    documentId = randomUUID();
  }
  const directory = path.join(root, '.piecemaker', 'word', documentId);
  await assertDocxDirectory(directory);
  return {
    root,
    file,
    relativeFile,
    documentId,
    fileIdentity: identity,
    directory,
    metadata: path.join(directory, 'review.json'),
  };
}

export function isDocxOriginal(target: DocxDocumentLocation) {
  return target.relativeFile.split(path.sep).some((segment) => ['pieces', 'pieces originales', 'originaux'].includes(segment.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr-FR')));
}
