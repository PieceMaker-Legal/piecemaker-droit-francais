import { createHash, randomUUID } from 'node:crypto';
import { rename, rm, stat, writeFile } from 'node:fs/promises';

import JSZip from 'jszip';

import type { DocxReview } from '../../../shared/piecemaker/docx-review.js';

import { DocxDocumentConflictError } from './docx-document-errors.js';
import { DocxDocumentLocationError, type DocxDocumentLocation } from './docx-document-location.service.js';
import { commitDocxTransaction } from './docx-document-state.service.js';

export async function readDocxDocumentVersion(filePath: string): Promise<number> {
  return (await stat(filePath)).mtimeMs;
}

async function normalizeFontThemes(buffer: Buffer): Promise<Buffer> {
  const archive = await JSZip.loadAsync(buffer);
  let changed = false;
  for (const part of archive.file(/^word\/.*\.xml$/)) {
    const original = await part.async('string');
    const normalized = original.replace(/<w:rFonts\b[^>]*>/g, tag => tag.replace(/\bw:csTheme=/g, 'w:cstheme='));
    if (normalized === original) continue;
    archive.file(part.name, normalized);
    changed = true;
  }
  return changed ? archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }) : buffer;
}

export { DocxDocumentConflictError } from './docx-document-errors.js';

const pendingWrites = new Map<string, Promise<number>>();

export function saveDocxDocument(filePath: string, buffer: Buffer, expectedVersion?: number): Promise<number> {
  const previous = pendingWrites.get(filePath) ?? Promise.resolve();
  const operation: Promise<number> = previous.catch(() => {}).then(() => writeDocxDocument(filePath, buffer, expectedVersion)).finally(() => {
    if (pendingWrites.get(filePath) === operation) pendingWrites.delete(filePath);
  });
  pendingWrites.set(filePath, operation);
  return operation;
}

type DocxStateChanges = { buffer: Buffer; review?: DocxReview; snapshots?: { id: string; buffer: Buffer }[]; expectedVersion?: number };

export async function commitDocxState(target: DocxDocumentLocation, changes: DocxStateChanges) {
  const buffer = await normalizeFontThemes(changes.buffer);
  const files = (changes.snapshots ?? []).map(({ id, buffer }) => {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new DocxDocumentLocationError('Identifiant de version invalide.');
    return { name: `${id}.docx`, bytes: buffer };
  });
  if (changes.review) {
    changes.review.sha256 = createHash('sha256').update(buffer).digest('hex');
    files.push({ name: 'review.json', bytes: Buffer.from(JSON.stringify(changes.review, null, 2)) });
  }
  return commitDocxTransaction(target, buffer, files, changes.expectedVersion);
}

async function writeDocxDocument(filePath: string, buffer: Buffer, expectedVersion?: number): Promise<number> {
  const normalized = await normalizeFontThemes(buffer);
  const temporaryPath = `${filePath}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, normalized);
    if (expectedVersion !== undefined && await readDocxDocumentVersion(filePath) !== expectedVersion) {
      throw new DocxDocumentConflictError('Le document a été modifié ailleurs. Vos modifications sont conservées dans l’éditeur.');
    }
    await rename(temporaryPath, filePath);
    return await readDocxDocumentVersion(filePath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}
