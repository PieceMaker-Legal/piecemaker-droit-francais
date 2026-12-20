import { createHash, randomUUID } from 'node:crypto';
import { copyFile, lstat, mkdir, readFile, readdir, realpath, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { withDocxReviewLock } from './docx-review-lock.js';

type DocxDocumentIdentity = { id: string; identity: string; relativeFile: string; migratedFrom?: string };
type DocxDocumentCatalog = { version: 1; documents: DocxDocumentIdentity[] };

export function docxFileIdentity(value: { dev: number; ino: number; birthtimeMs: number }) {
  return `${value.dev}:${value.ino}:${value.birthtimeMs}`;
}

function catalogFile(root: string) {
  return path.join(root, '.piecemaker', 'word', 'documents.json');
}

async function readCatalog(root: string): Promise<DocxDocumentCatalog> {
  try {
    const file = catalogFile(root);
    if (!(await lstat(file)).isFile()) throw new Error('Invalid DOCX document catalog.');
    const catalog = JSON.parse(await readFile(file, 'utf8')) as DocxDocumentCatalog;
    if (catalog.version !== 1 || !Array.isArray(catalog.documents) || catalog.documents.some((entry) => !entry || !/^[a-f0-9-]{36}$/.test(entry.id) || typeof entry.identity !== 'string' || typeof entry.relativeFile !== 'string')) throw new Error('Invalid DOCX document catalog.');
    return catalog;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { version: 1, documents: [] };
    throw error;
  }
}

async function writeCatalog(root: string, catalog: DocxDocumentCatalog) {
  const file = catalogFile(root);
  const directory = path.dirname(file);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  if (!(await realpath(directory)).startsWith(root + path.sep)) throw new Error('DOCX document catalog is outside the project.');
  const temporary = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(catalog), { mode: 0o600 });
  await rename(temporary, file);
}

export async function registerDocxDocument(root: string, id: string, identity: string, relativeFile: string) {
  const lock = path.join(root, '.piecemaker', 'word', 'identity-lock');
  await assertDocxDirectory(lock);
  return withDocxReviewLock(lock, async () => {
    const catalog = await readCatalog(root);
    const byIdentity = catalog.documents.find((entry) => entry.identity === identity);
    if (byIdentity) {
      if (byIdentity.relativeFile !== relativeFile) {
        await writeCatalog(root, { version: 1, documents: catalog.documents.map((entry) => entry.id === byIdentity.id ? { ...entry, relativeFile } : entry) });
      }
      return byIdentity.id;
    }
    const previous = catalog.documents.find((entry) => entry.id === id);
    const next = catalog.documents.filter((entry) => entry.id !== id);
    next.push({ ...previous, id, identity, relativeFile });
    await writeCatalog(root, { version: 1, documents: next });
    return id;
  });
}

export async function findDocxDocument(root: string, identity: string) {
  return (await readCatalog(root)).documents.find((entry) => entry.identity === identity) ?? null;
}

export async function assertDocxDirectory(directory: string) {
  try {
    if (await realpath(directory) !== directory) throw new Error('Invalid DOCX storage directory.');
  } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
}

export async function migrateDocxRecords(root: string, relativeFile: string, identity: string, birthtime: number) {
  const key = createHash('sha256').update(relativeFile).digest('hex');
  const storage = path.join(root, '.piecemaker');
  const history = path.join(storage, 'word', key);
  const sources = path.join(storage, 'docx-note-citations', key, 'sources.json');
  const review = path.join(history, 'review.json');
  const present = async (file: string) => {
    try {
      const info = await lstat(file);
      if (!info.isFile() || await realpath(file) !== file) throw new Error('Invalid legacy DOCX record.');
      return info;
    } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; return null; }
  };
  const oldReview = await present(review);
  const oldSources = await present(sources);
  if (!oldReview && !oldSources) return;
  const lock = path.join(storage, 'word', 'identity-lock');
  await assertDocxDirectory(lock);
  return withDocxReviewLock(lock, async () => {
    const catalog = await readCatalog(root);
    const existing = catalog.documents.find((entry) => entry.identity === identity);
    if (existing) return existing.id;
    if (catalog.documents.some((entry) => entry.relativeFile === relativeFile || entry.migratedFrom === relativeFile)) return;
    if (oldSources && oldSources.size > 32 * 1024 * 1024) throw new Error('Oversized DOCX note registry.');
    if (oldReview) {
      const hash = createHash('sha256').update(await readFile(path.join(root, relativeFile))).digest('hex');
      if (JSON.parse(await readFile(review, 'utf8')).sha256 !== hash) return;
    } else if (!birthtime || birthtime > oldSources!.mtimeMs) return;
    const id = randomUUID();
    const directory = path.join(storage, 'word', id);
    await mkdir(directory, { mode: 0o700 });
    if (oldReview) {
      for (const name of await readdir(history)) {
        if (!/^(review\.json|[a-f0-9-]{36}\.docx)$/.test(name)) continue;
        const file = path.join(history, name);
        if (await present(file)) await copyFile(file, path.join(directory, name));
      }
    }
    if (oldSources && JSON.parse(await readFile(sources, 'utf8')).documentPath === relativeFile) await copyFile(sources, path.join(directory, 'sources.json'));
    catalog.documents.push({ id, identity, relativeFile, migratedFrom: relativeFile });
    await writeCatalog(root, catalog);
    return id;
  });
}
