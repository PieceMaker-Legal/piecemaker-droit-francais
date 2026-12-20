import { createHash, randomUUID } from 'node:crypto';
import { link, lstat, mkdir, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { docxFileIdentity, registerDocxDocument } from './docx-document-identity.store.js';
import { DocxDocumentConflictError } from './docx-document-errors.js';
import type { DocxDocumentLocation } from './docx-document-location.service.js';
import { withDocxReviewLock } from './docx-review-lock.js';

type PendingSave = { documentId: string; relativeFile: string; identity: string; files: { name: string; digest: string }[] };

const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const transactionPath = (root: string) => path.join(root, '.piecemaker', 'word', 'transactions');
const temporary = (target: string, id: string) => path.join(path.dirname(target), `.pm-docx-${id}-${path.basename(target)}.tmp`);

async function finishSave(root: string, id: string, pending: PendingSave) {
  const { documentId, relativeFile, identity, files } = pending;
  const file = path.resolve(root, relativeFile);
  const directory = path.join(root, '.piecemaker', 'word', documentId);
  if (!/^[a-f0-9-]{36}$/.test(documentId) || !file.startsWith(root + path.sep) || !file.toLowerCase().endsWith('.docx')
    || await realpath(path.dirname(file)) !== path.dirname(file) || await realpath(directory) !== directory
    || !Array.isArray(files) || files.some(({ name }) => !/^(review\.json|[a-f0-9-]{36}\.docx)$/.test(name))) {
    throw new Error('Invalid DOCX transaction.');
  }
  const info = await lstat(file).catch((error) => { if (error.code !== 'ENOENT') throw error; });
  const installed = info?.isFile() && docxFileIdentity(info) === identity;
  for (const entry of files) {
    const target = path.join(directory, entry.name);
    const staged = temporary(target, id);
    if (!installed) await rm(staged, { force: true });
    else {
      const current = await lstat(staged).then(() => staged, (error) => { if (error.code !== 'ENOENT') throw error; return target; });
      if (!(await lstat(current)).isFile() || digest(await readFile(current)) !== entry.digest) throw new Error('Invalid DOCX transaction data.');
      if (current === staged) await rename(staged, target);
    }
  }
  if (installed) await registerDocxDocument(root, documentId, identity, relativeFile);
  await rm(temporary(file, id), { force: true });
  await rm(path.join(transactionPath(root), id + '.json'), { force: true });
  return installed && info ? info.mtimeMs : undefined;
}

export async function recoverDocxTransactions(root: string) {
  const directory = transactionPath(root);
  const journals = async () => (await readdir(directory)).filter((name) => /^[a-f0-9-]{36}\.json$/.test(name));
  try {
    if (await realpath(directory) !== directory) throw new Error('Invalid DOCX transaction directory.');
    if (!(await journals()).length) return;
  } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return; throw error; }
  await withDocxReviewLock(directory, async () => {
    for (const name of await journals()) {
      const journal = path.join(directory, name);
      if (!(await lstat(journal)).isFile()) throw new Error('Invalid DOCX transaction journal.');
      await finishSave(root, name.slice(0, -5), JSON.parse(await readFile(journal, 'utf8')));
    }
  });
}

export async function commitDocxTransaction(target: DocxDocumentLocation, document: Buffer, files: { name: string; bytes: Buffer }[], expectedVersion?: number) {
  const { root, file, documentId, relativeFile } = target;
  const directory = transactionPath(root);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await mkdir(target.directory, { recursive: true, mode: 0o700 });
  if (await realpath(directory) !== directory || await realpath(target.directory) !== target.directory) throw new Error('Invalid DOCX transaction directory.');
  return withDocxReviewLock(directory, async () => {
    const id = randomUUID();
    const journal = path.join(directory, id + '.json');
    const staged = temporary(file, id);
    const stagedFiles: string[] = [];
    let installed = false;
    try {
      const stage = async (name: string, bytes: Buffer) => {
        await writeFile(name, bytes, { mode: 0o600, flag: 'wx' });
        stagedFiles.push(name);
      };
      await stage(staged, document);
      for (const entry of files) await stage(temporary(path.join(target.directory, entry.name), id), entry.bytes);
      const pending = { documentId, relativeFile, identity: docxFileIdentity(await stat(staged)), files: files.map(({ name, bytes }) => ({ name, digest: digest(bytes) })) };
      await stage(journal + '.tmp', Buffer.from(JSON.stringify(pending)));
      await rename(journal + '.tmp', journal);
      if (expectedVersion === undefined) {
        try { await link(staged, file); }
        catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new DocxDocumentConflictError('Ce document existe déjà.');
          throw error;
        }
      } else {
        const current = await lstat(file);
        if (!current.isFile() || current.mtimeMs !== expectedVersion || docxFileIdentity(current) !== target.fileIdentity) {
          throw new DocxDocumentConflictError('Le document a été modifié ailleurs. Vos modifications sont conservées dans l’éditeur.');
        }
        await rename(staged, file);
      }
      installed = true;
      const version = await finishSave(root, id, pending);
      if (version === undefined) throw new DocxDocumentConflictError('Le document a été remplacé.');
      return version;
    } finally {
      if (!installed) await Promise.all([...stagedFiles, journal].map((name) => rm(name, { force: true })));
    }
  });
}
