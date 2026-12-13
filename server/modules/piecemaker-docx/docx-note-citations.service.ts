import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import JSZip from 'jszip';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';

import type { SourceConnectors } from '@/modules/piecemaker-suivi/index.js';

import type { DocxNoteCitation, DocxNoteCitationSource } from '../../../shared/piecemaker/docx-note-citations.js';
import type { DocxNoteSourceResult } from '../../../shared/piecemaker/docx-note-source-result.js';

import { withDocxReviewLock } from './docx-review-lock.js';
import { resolveLegalNoteSource } from './legal-note-source.js';
import { resolvePieceNoteSource } from './piece-note-source.js';
import { resolveSpreadsheetNoteSource } from './spreadsheet-note-source.js';

const WORD_NAMESPACE = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const MAX_DOCX_BYTES = 100 * 1024 * 1024;
const MAX_RECORD_BYTES = 32 * 1024 * 1024;
const operations = new Map<string, Promise<DocxNoteCitation>>();

type NoteType = 'footnote' | 'endnote';
type NoteLocation = { root: string; file: string; relativeFile: string; directory: string; record: string };
type NoteEntry = { note: NonNullable<DocxNoteCitation['note']>; ids: number[]; sources: DocxNoteCitationSource[] };
type NoteRecord = { version: 1; documentPath: string; notes: NoteEntry[] };

export class DocxNoteCitationError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

function hash(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function within(root: string, file: string) {
  const relative = path.relative(root, file);
  return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative);
}

export async function location(project: string, filename: string): Promise<NoteLocation> {
  const root = await realpath(project);
  const unresolved = path.resolve(root, filename);
  if (!within(root, unresolved) || !unresolved.toLowerCase().endsWith('.docx')) throw new DocxNoteCitationError('Document Word hors du dossier.', 403);
  let file: string;
  try { file = await realpath(unresolved); } catch { throw new DocxNoteCitationError('Document Word introuvable.', 404); }
  if (!within(root, file) || !file.toLowerCase().endsWith('.docx') || !(await stat(file)).isFile()) throw new DocxNoteCitationError('Document Word hors du dossier.', 403);
  const relativeFile = path.relative(root, file);
  const directory = path.join(root, '.piecemaker', 'docx-note-citations', hash(relativeFile));
  return { root, file, relativeFile, directory, record: path.join(directory, 'sources.json') };
}

export function parseXml(xml: string) {
  try {
    return new DOMParser({ errorHandler: (level, message) => { if (level !== 'warning') throw new Error(message); } })
      .parseFromString(xml, 'application/xml');
  } catch {
    throw new DocxNoteCitationError('Document Word illisible.');
  }
}

export async function loadArchive(file: string): Promise<JSZip> {
  const bytes = await readFile(file);
  if (bytes.length > MAX_DOCX_BYTES) throw new DocxNoteCitationError('Document Word trop volumineux.', 413);
  try { return await JSZip.loadAsync(bytes); } catch { throw new DocxNoteCitationError('Document Word illisible.'); }
}

export async function noteFingerprints(archive: JSZip, types: NoteType[]) {
  const fingerprints = new Map<string, string>();
  const documentPart = archive.file('word/document.xml');
  if (!documentPart) return fingerprints;
  const document = parseXml(await documentPart.async('string'));
  for (const type of types) {
    const referenceName = type === 'footnote' ? 'footnoteReference' : 'endnoteReference';
    const referenced = new Set([...document.getElementsByTagNameNS(WORD_NAMESPACE, referenceName)].map((element) => element.getAttributeNS(WORD_NAMESPACE, 'id')));
    const notePart = archive.file(`word/${type === 'footnote' ? 'footnotes' : 'endnotes'}.xml`);
    if (!referenced.size || !notePart) continue;
    const notes = parseXml(await notePart.async('string'));
    const noteName = type === 'footnote' ? 'footnote' : 'endnote';
    for (const note of [...notes.getElementsByTagNameNS(WORD_NAMESPACE, noteName)]) {
      const id = note.getAttributeNS(WORD_NAMESPACE, 'id') ?? '';
      const kind = note.getAttributeNS(WORD_NAMESPACE, 'type');
      const key = `${type}:${id}`;
      if (!referenced.has(id) || fingerprints.has(key) || (kind && kind !== 'normal')) continue;
      fingerprints.set(key, hash([...note.childNodes].map((node) => new XMLSerializer().serializeToString(node)).join('')));
    }
  }
  return fingerprints;
}

async function sourceFile(root: string, sourcePath: string) {
  const unresolved = path.resolve(root, sourcePath);
  if (!within(root, unresolved)) throw new DocxNoteCitationError('Pièce source hors du dossier.', 403);
  let file: string;
  try { file = await realpath(unresolved); } catch { throw new DocxNoteCitationError('Pièce source introuvable.', 404); }
  if (!within(root, file) || !(await stat(file)).isFile()) throw new DocxNoteCitationError('Pièce source hors du dossier.', 403);
  return file;
}

function validateSources(input: unknown): DocxNoteCitationSource[] {
  if (!Array.isArray(input) || input.length > 100) throw new DocxNoteCitationError('Sources de note invalides.');
  const ids = new Set<string>();
  return input.map((value) => {
    if (!value || typeof value !== 'object') throw new DocxNoteCitationError('Source de note invalide.');
    const source = value as Partial<DocxNoteCitationSource>;
    if (typeof source.id !== 'string' || !source.id || source.id.length > 200 || ids.has(source.id)
      || !['case', 'article', 'document', 'code', 'pdf', 'docx', 'xlsx', 'text'].includes(source.kind ?? '')
      || typeof source.reference !== 'string' || !source.reference || source.reference.length > 4096
      || (source.title !== undefined && (typeof source.title !== 'string' || source.title.length > 1000))
      || typeof source.fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(source.fingerprint)
      || typeof source.provenance !== 'string' || !source.provenance || source.provenance.length > 1000
      || !['complete', 'partial'].includes(source.completeness ?? '')
      || (source.context !== undefined && (typeof source.context !== 'string' || source.context.length > 8000))
      || (source.validFrom !== undefined && (typeof source.validFrom !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(source.validFrom)))
      || (source.validTo !== undefined && (typeof source.validTo !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(source.validTo)))
      || (source.requestedDate !== undefined && (typeof source.requestedDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(source.requestedDate)))
      || (source.officialUrl !== undefined && (typeof source.officialUrl !== 'string' || (!source.officialUrl.startsWith('https://www.legifrance.gouv.fr/') && !/^https:\/\/www\.courdecassation\.fr\/decision\/[a-f0-9]{24}$/i.test(source.officialUrl))))
      || (source.sourceOrigin !== undefined && !['tool-result', 'decision-cache'].includes(source.sourceOrigin))
      || (source.text !== undefined && (typeof source.text !== 'string' || source.text.length > 20_000_000 || !['article', 'case'].includes(source.kind ?? '')))
      || (source.missingAnnexes !== undefined && (!Array.isArray(source.missingAnnexes) || source.missingAnnexes.length > 100 || source.missingAnnexes.some((item) => typeof item !== 'string' || item.length > 500)))
      || (source.documentPath !== undefined && (typeof source.documentPath !== 'string' || !source.documentPath || path.isAbsolute(source.documentPath)))
      || (source.ambiguous !== undefined && typeof source.ambiguous !== 'boolean')
      || !Array.isArray(source.quotes) || !source.quotes.length || source.quotes.length > 100) {
      throw new DocxNoteCitationError('Source de note invalide.');
    }
    ids.add(source.id);
    for (const quote of source.quotes) {
      if (!quote || typeof quote.quote !== 'string' || !quote.quote || quote.quote.length > 8000
        || !Number.isSafeInteger(quote.start) || quote.start < 0 || !Number.isSafeInteger(quote.end) || quote.end - quote.start !== quote.quote.length
        || (quote.page !== undefined && (!Number.isSafeInteger(quote.page) || quote.page < 1))
        || (quote.sheet !== undefined && typeof quote.sheet !== 'string')
        || (quote.cell !== undefined && typeof quote.cell !== 'string')) throw new DocxNoteCitationError('Extrait de note invalide.');
    }
    return source as DocxNoteCitationSource;
  });
}

export async function readRecord(target: NoteLocation): Promise<NoteRecord | null> {
  try {
    const directory = await realpath(target.directory);
    if (!within(target.root, directory) || !(await stat(directory)).isDirectory()) throw new Error('Invalid note directory');
    const record = await lstat(target.record);
    const recordPath = await realpath(target.record);
    if (!record.isFile() || !within(target.root, recordPath)) throw new Error('Invalid note record path');
    if ((await stat(target.record)).size > MAX_RECORD_BYTES) throw new Error('Oversized note registry');
    const value = JSON.parse(await readFile(target.record, 'utf8')) as Partial<NoteRecord>;
    if (value.version !== 1 || typeof value.documentPath !== 'string' || !Array.isArray(value.notes)) throw new Error('Invalid note registry');
    const notes = value.notes.map((entry) => {
      if (!entry || !entry.note || entry.note.part !== 'body' || !['footnote', 'endnote'].includes(entry.note.type)
        || !Number.isSafeInteger(entry.note.id) || typeof entry.note.fingerprint !== 'string'
        || !/^[a-f0-9]{64}$/.test(entry.note.fingerprint) || !Array.isArray(entry.ids)
        || !entry.ids.every((id) => Number.isSafeInteger(id) && id >= 0) || !Array.isArray(entry.sources)) throw new Error('Invalid note entry');
      return { note: entry.note, ids: entry.ids, sources: validateSources(entry.sources) };
    });
    return { version: 1, documentPath: value.documentPath, notes };
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new DocxNoteCitationError('Registre des notes illisible.', 500);
  }
}

async function currentNote(target: NoteLocation, type: NoteType, id: number) {
  if (!Number.isSafeInteger(id) || id < 0) throw new DocxNoteCitationError('Identifiant de note invalide.');
  const fingerprints = await noteFingerprints(await loadArchive(target.file), [type]);
  const fingerprint = fingerprints.get(`${type}:${id}`);
  return fingerprint ? { part: 'body' as const, type, id, fingerprint, copies: [...fingerprints.values()].filter((value) => value === fingerprint).length } : null;
}

function output(note: NonNullable<DocxNoteCitation['note']>, sources: DocxNoteCitationSource[], status: DocxNoteCitation['status']): DocxNoteCitation {
  return { status, note, sources };
}

function sourceMetadata(sources: DocxNoteCitationSource[]) {
  return sources.map(({ text, ...source }) => source);
}

export function citationOf(record: NoteRecord | null, relativeFile: string, note: NonNullable<DocxNoteCitation['note']> & { copies: number }): DocxNoteCitation {
  if (!record || record.documentPath !== relativeFile) return output(note, [], 'ordinary');
  const matches = record.notes.filter((entry) => entry.note.type === note.type && entry.note.fingerprint === note.fingerprint);
  const exact = matches.filter((entry) => entry.ids.includes(note.id));
  const selected = exact.length || note.copies > 1 || matches.length > 1 ? exact : matches;
  const entry = selected[0];
  if (!entry) {
    const stale = record.notes.find((candidate) => candidate.note.type === note.type && candidate.ids.includes(note.id));
    return stale ? output(note, sourceMetadata(stale.sources), 'stale') : output(note, [], 'ordinary');
  }
  const sources = [...new Map(selected.flatMap((match) => match.sources).map((source) => [source.id, source])).values()];
  return output(note, sourceMetadata(sources), note.copies > 1 || matches.length > 1 || sources.some((source) => source.ambiguous) ? 'ambiguous' : sources.length ? 'verified' : 'ordinary');
}

export async function readDocxNoteCitations(project: string, filename: string, type: NoteType, id: number): Promise<DocxNoteCitation> {
  const target = await location(project, filename);
  const note = await currentNote(target, type, id);
  if (!note) return { status: 'unavailable', sources: [] };
  return citationOf(await readRecord(target), target.relativeFile, note);
}

export async function readDocxSourcesVersion(project: string, filename: string): Promise<number> {
  const target = await location(project, filename);
  try {
    const directory = await realpath(target.directory);
    const record = await lstat(target.record);
    const recordPath = await realpath(target.record);
    if (!within(target.root, directory) || !record.isFile() || !within(target.root, recordPath)) throw new Error('Invalid note record path');
    return record.mtimeMs;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 0;
    throw new DocxNoteCitationError('Registre des notes illisible.', 500);
  }
}

export function writeDocxNoteCitations(project: string, filename: string, type: NoteType, id: number, sourcesInput: unknown, expectedFingerprint?: string): Promise<DocxNoteCitation> {
  const previous = operations.get(path.resolve(project, filename)) ?? Promise.resolve({ status: 'ordinary', sources: [] } as DocxNoteCitation);
  const operation = previous.catch(() => ({ status: 'ordinary', sources: [] } as DocxNoteCitation)).then(async () => {
    const target = await location(project, filename);
    const note = await currentNote(target, type, id);
    if (!note) throw new DocxNoteCitationError('Note native introuvable.', 404);
    if (expectedFingerprint && expectedFingerprint !== note.fingerprint) throw new DocxNoteCitationError('La note a changé pendant la vérification.', 409);
    const incoming = validateSources(sourcesInput);
    await mkdir(path.dirname(target.directory), { recursive: true, mode: 0o700 });
    await mkdir(target.directory, { recursive: true, mode: 0o700 });
    if (!within(target.root, await realpath(target.directory))) throw new DocxNoteCitationError('Registre des notes hors du dossier.', 403);
    return withDocxReviewLock(target.directory, async () => {
      const currentNoteRecord = await currentNote(target, type, id);
      if (!currentNoteRecord || currentNoteRecord.fingerprint !== note.fingerprint) throw new DocxNoteCitationError('La note a changé depuis sa lecture.', 409);
      for (const source of incoming) {
        if (!source.documentPath) continue;
        const file = await sourceFile(target.root, source.documentPath);
        if (hash(await readFile(file)) !== source.fingerprint) throw new DocxNoteCitationError('Pièce source modifiée depuis sa vérification.', 409);
      }
      const current = await readRecord(target);
      const entries = current?.documentPath === target.relativeFile ? current.notes : [];
      const matches = entries.filter((entry) => entry.note.type === type && entry.note.fingerprint === note.fingerprint);
      const existing = matches.find((entry) => entry.ids.includes(id)) ?? (note.copies === 1 && matches.length === 1 ? matches[0] : undefined);
      const merged = new Map((existing?.sources ?? []).map((source) => [source.id, source]));
      for (const source of incoming) merged.set(source.id, source);
      const nextEntry: NoteEntry = { note, ids: [...new Set([...(existing?.ids ?? []), id])], sources: [...merged.values()] };
      const nextEntries = existing
        ? entries.map((entry) => entry === existing ? nextEntry : entry)
        : [...entries, nextEntry];
      const record: NoteRecord = { version: 1, documentPath: target.relativeFile, notes: nextEntries };
      const serialized = JSON.stringify(record);
      if (Buffer.byteLength(serialized) > MAX_RECORD_BYTES) throw new DocxNoteCitationError('Registre des notes trop volumineux.', 413);
      const temporary = `${target.record}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, serialized, { mode: 0o600 });
        await rename(temporary, target.record);
      } finally { await rm(temporary, { force: true }); }
      return output(note, nextEntry.sources, note.copies > 1 || nextEntry.sources.some((source) => source.ambiguous) ? 'ambiguous' : nextEntry.sources.length ? 'verified' : 'ordinary');
    });
  });
  operations.set(path.resolve(project, filename), operation);
  return operation.finally(() => {
    if (operations.get(path.resolve(project, filename)) === operation) operations.delete(path.resolve(project, filename));
  });
}

async function noteIdAt(file: string, type: NoteType, number: number) {
  if (!Number.isSafeInteger(number) || number < 1) throw new DocxNoteCitationError('Numéro de note invalide.');
  let archive: JSZip;
  try { archive = await JSZip.loadAsync(await readFile(file)); } catch { throw new DocxNoteCitationError('Document Word illisible.'); }
  const documentXml = await archive.file('word/document.xml')?.async('string');
  if (!documentXml) throw new DocxNoteCitationError('Document Word illisible.');
  const ids = [...new Set([...parseXml(documentXml).getElementsByTagNameNS(WORD_NAMESPACE, type === 'footnote' ? 'footnoteReference' : 'endnoteReference')]
    .map((element) => Number(element.getAttributeNS(WORD_NAMESPACE, 'id'))))];
  const id = ids[number - 1];
  if (id === undefined) throw new DocxNoteCitationError(`Le document compte ${ids.length} note(s) ${type === 'footnote' ? 'de bas de page' : 'de fin'} : la note ${number} n’existe pas.`, 404);
  return id;
}

export async function linkDocxNoteLegal(project: string, filename: string, type: NoteType, number: number, reference: string, quote: string, readSource: SourceConnectors['source']) {
  if (!/^(?:(?:LEGIARTI|JURITEXT|CETATEXT|CONSTEXT)\d{12}|[0-9a-f]{24})$/.test(reference) || !quote.trim() || quote.length > 8000) throw new DocxNoteCitationError('Identifiant juridique ou extrait invalide.');
  const target = await location(project, filename);
  const id = await noteIdAt(target.file, type, number);
  const note = await currentNote(target, type, id);
  if (!note) throw new DocxNoteCitationError('Note native introuvable.', 404);
  const info = await readSource(project, reference);
  if (!info || info.kind === 'piece') throw new DocxNoteCitationError('Texte officiel indisponible.', 422);
  const result = resolveLegalNoteSource({
    kind: info.kind === 'texte' ? 'article' : 'case', id: reference, title: info.title, text: info.text,
    quotes: [{ quote }], completeness: 'complete', sourceOrigin: 'tool-result',
    validFrom: info.validity?.from, validTo: info.validity?.to ?? undefined,
  });
  if (!result.source.quotes.length) throw new DocxNoteCitationError('Extrait introuvable dans la source juridique.', 422);
  return writeDocxNoteCitations(project, filename, type, id, [result.source], note.fingerprint);
}

export async function linkDocxNotePiece(project: string, filename: string, type: NoteType, number: number, piece: { reference: string; quote: string; context?: string }): Promise<DocxNoteCitation> {
  const target = await location(project, filename);
  const id = await noteIdAt(target.file, type, number);
  const note = await currentNote(target, type, id);
  if (!note) throw new DocxNoteCitationError('Note native introuvable.', 404);
  let resolved: Awaited<ReturnType<typeof resolvePieceNoteSource>>;
  try { resolved = await resolvePieceNoteSource({ project, ...piece }); } catch (error) { throw new DocxNoteCitationError(error instanceof Error ? error.message : 'Pièce illisible.'); }
  if (resolved.status === 'stale' || !resolved.source.quotes.length) throw new DocxNoteCitationError('Extrait introuvable mot pour mot dans la pièce.', 422);
  return writeDocxNoteCitations(project, filename, type, id, [resolved.source], note.fingerprint);
}

export function recordedSource(record: NoteRecord | null, type: NoteType, fingerprint: string, sourceId: string, id: number) {
  const matches = record?.notes.filter((entry) => entry.note.type === type && entry.note.fingerprint === fingerprint) ?? [];
  const exact = matches.filter((entry) => entry.ids.includes(id));
  return (exact.length ? exact : matches)
    .flatMap((entry) => entry.sources)
    .find((entry) => entry.id === sourceId);
}

export async function resolveDocxNoteSource(project: string, filename: string, type: NoteType, id: number, sourceId: string): Promise<DocxNoteSourceResult> {
  const citation = await readDocxNoteCitations(project, filename, type, id);
  if (!citation.note || citation.status === 'stale' || citation.status === 'unavailable') return { kind: 'unavailable', message: 'La note a changé depuis sa liaison.' };
  if (!citation.sources.some((source) => source.id === sourceId)) return { kind: 'unavailable', message: 'Source citée indisponible.' };
  const target = await location(project, filename);
  return resolveRecordedSource(project, recordedSource(await readRecord(target), type, citation.note.fingerprint, sourceId, id));
}

export async function resolveRecordedSource(project: string, source: DocxNoteCitationSource | undefined): Promise<DocxNoteSourceResult> {
  if (!source) return { kind: 'unavailable', message: 'Source citée indisponible.' };
  const quote = source.quotes[0];
  if (!quote) return { kind: 'unavailable', message: 'Passage cité indisponible.' };
  if (source.kind === 'article' || source.kind === 'case') {
    if (!source.text) return { kind: 'unavailable', message: 'Copie juridique indisponible.' };
    try {
      const result = resolveLegalNoteSource({
        kind: source.kind,
        id: source.reference,
        title: source.title ?? source.reference,
        text: source.text,
        quotes: source.quotes.map(({ quote: passage }) => ({ quote: passage })),
        completeness: source.completeness,
        sourceOrigin: source.sourceOrigin,
        validFrom: source.validFrom,
        validTo: source.validTo,
        requestedDate: source.requestedDate,
        requestedAnnexes: source.missingAnnexes,
        availableAnnexes: [],
      });
      return result.source.fingerprint === source.fingerprint
        ? { kind: 'legal', result }
        : { kind: 'legal', result: { ...result, status: 'stale', text: undefined, matches: [], source } };
    } catch { return { kind: 'unavailable', message: 'Copie juridique invalide.' }; }
  }
  if (source.kind === 'xlsx') {
    if (!quote.sheet || !quote.cell) return { kind: 'unavailable', message: 'Cellule citée indisponible.' };
    try {
      return { kind: 'spreadsheet', result: await resolveSpreadsheetNoteSource({
        project, reference: source.documentPath ?? source.reference, sheet: quote.sheet, range: quote.cell, fingerprint: source.fingerprint,
      }) };
    } catch { return { kind: 'unavailable', message: 'Classeur cité indisponible.' }; }
  }
  try {
    const result = await resolvePieceNoteSource({
      project, reference: source.documentPath ?? source.reference, quote: quote.quote, context: source.context,
    });
    return result.source.fingerprint === source.fingerprint
      ? { kind: 'piece', result }
      : { kind: 'piece', result: { ...result, status: 'stale', source, excerpt: undefined, locations: [] } };
  } catch { return { kind: 'unavailable', message: 'Pièce citée indisponible.' }; }
}
