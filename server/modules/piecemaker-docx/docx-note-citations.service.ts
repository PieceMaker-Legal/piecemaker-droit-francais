import { createHash, randomUUID } from 'node:crypto';
import { lstat, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import JSZip from 'jszip';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';

import type { SourceConnectors } from '@/modules/piecemaker-suivi/index.js';

import type { DocxNoteCitation, DocxNoteCitationSource, DocxNoteSourceLink } from '../../../shared/piecemaker/docx-note-citations.js';
import type { DocxNoteSourceResult } from '../../../shared/piecemaker/docx-note-source-result.js';

import { PieceLocationError } from './docx-document-errors.js';
import { locateDocxDocument, DocxDocumentLocationError } from './docx-document-location.service.js';
import { withDocxReviewLock } from './docx-review-lock.js';
import { resolveLegalNoteSource } from './legal-note-source.js';
import { resolvePieceNoteSource, resolvePieceNoteSources } from './piece-note-source.js';
import { InvalidCellError, resolveSpreadsheetNoteSource } from './spreadsheet-note-source.js';

const WORD_NAMESPACE = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const MAX_DOCX_BYTES = 100 * 1024 * 1024;
const MAX_RECORD_BYTES = 32 * 1024 * 1024;


type NoteType = 'footnote' | 'endnote';
type NoteLocation = { root: string; file: string; relativeFile: string; directory: string; record: string };
type NoteEntry = { note: NonNullable<DocxNoteCitation['note']>; ids: number[]; sources: DocxNoteCitationSource[] };
type NoteRecord = { version: 1; documentPath: string; notes: NoteEntry[] };

export class DocxNoteCitationError extends Error {
  constructor(message: string, public status = 400, public english = 'Cannot save the link.') { super(message); }
}

function missingFile(field: 'document' | 'piece', name: string) {
  const relative = !path.isAbsolute(name) && !path.win32.isAbsolute(name) && !name.split(/[\\/]/).includes('..');
  const suffix = relative ? `: ${name}` : '.';
  return new DocxNoteCitationError(field === 'piece' ? 'Pièce introuvable' + suffix : 'Document Word introuvable.',
    404, `${field} was not found in the case folder${suffix}`);
}

function hash(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function within(root: string, file: string) {
  const relative = path.relative(root, file);
  return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative);
}

export async function location(project: string, filename: string, register = false): Promise<NoteLocation> {
  try {
    const target = await locateDocxDocument(project, filename, { register });
    return { ...target, record: path.join(target.directory, 'sources.json') };
  } catch (error) {
    if (error instanceof DocxDocumentLocationError) throw new DocxNoteCitationError(error.message, error.status, 'document must be in the case folder.');
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw missingFile('document', filename);
    throw new DocxNoteCitationError('Registre des notes illisible.', 500);
  }
}

export function parseXml(xml: string) {
  try {
    return new DOMParser({ errorHandler: (level, message) => { if (level !== 'warning') throw new Error(message); } })
      .parseFromString(xml, 'application/xml');
  } catch {
    throw new DocxNoteCitationError('Document Word illisible.', 400, 'Cannot read document as a DOCX file.');
  }
}

export async function loadArchive(file: string): Promise<JSZip> {
  const bytes = await readFile(file);
  if (bytes.length > MAX_DOCX_BYTES) throw new DocxNoteCitationError('Document Word trop volumineux.', 413, 'document is too large.');
  try { return await JSZip.loadAsync(bytes); } catch { throw new DocxNoteCitationError('Document Word illisible.', 400, 'Cannot read document as a DOCX file.'); }
}

export async function noteFingerprints(archive: JSZip, types: NoteType[], references?: Map<string, string>) {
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
      references?.set(key, [...note.getElementsByTagNameNS(WORD_NAMESPACE, 't')].map((node) => node.textContent).join('').trim());
      fingerprints.set(key, hash([...note.childNodes].map((node) => new XMLSerializer().serializeToString(node)).join('')));
    }
  }
  return fingerprints;
}

async function sourceFile(root: string, sourcePath: string) {
  const unresolved = path.resolve(root, sourcePath);
  if (!within(root, unresolved)) throw new DocxNoteCitationError('Pièce source hors du dossier.', 403, 'piece must be in the case folder.');
  let file: string;
  try { file = await realpath(unresolved); } catch { throw new DocxNoteCitationError('Pièce source introuvable.', 404); }
  if (!within(root, file) || !(await stat(file)).isFile()) throw new DocxNoteCitationError('Pièce source hors du dossier.', 403, 'piece must be in the case folder.');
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

function mergeSources(existing: DocxNoteCitationSource[], incoming: DocxNoteCitationSource[]) {
  const sources = new Map(existing.map((source) => [source.id, source]));
  for (const source of incoming) {
    const previous = sources.get(source.id);
    if (!previous || previous.fingerprint !== source.fingerprint || source.documentPath) {
      sources.set(source.id, source);
      continue;
    }
    const quotes = new Map([...previous.quotes, ...source.quotes].map((quote) => [
      `${quote.start}:${quote.end}:${quote.page ?? ''}:${quote.sheet ?? ''}:${quote.cell ?? ''}:${quote.quote}`,
      quote,
    ]));
    sources.set(source.id, { ...source, quotes: [...quotes.values()], ...(previous.ambiguous || source.ambiguous ? { ambiguous: true } : {}) });
  }
  return validateSources([...sources.values()]);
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
    return { version: 1, documentPath: target.relativeFile, notes };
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
  return sourcesVersionAt(await location(project, filename));
}

export async function sourcesVersionAt(target: Pick<NoteLocation, 'directory' | 'root'>): Promise<number> {
  const file = path.join(target.directory, 'sources.json');
  try {
    const directory = await realpath(target.directory);
    const record = await lstat(file);
    const recordPath = await realpath(file);
    if (!within(target.root, directory) || !record.isFile() || !within(target.root, recordPath)) throw new Error('Invalid note record path');
    return record.mtimeMs;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 0;
    throw new DocxNoteCitationError('Registre des notes illisible.', 500);
  }
}

type PreparedSourceLink = { type: NoteType; id: number; fingerprint?: string; sources: DocxNoteCitationSource[]; contextMiss?: boolean };

async function saveLinks(target: NoteLocation, links: PreparedSourceLink[], report = false) {
  return withDocxReviewLock(target.directory, async () => {
    const fingerprints = await noteFingerprints(await loadArchive(target.file), ['footnote', 'endnote']);
    const entries = (await readRecord(target))?.notes ?? [];
    const results: Array<DocxNoteCitation & { unchanged?: boolean; replaced?: boolean; source?: DocxNoteCitation['sources'][number]; contextMiss?: boolean }> = [];
    const checked = new Map<string, string>();
    for (const { type, id, fingerprint: expected, sources, contextMiss } of links) {
      if (!Number.isSafeInteger(id) || id < 0) throw new DocxNoteCitationError('Identifiant de note invalide.');
      const fingerprint = fingerprints.get(`${type}:${id}`);
      if (expected && fingerprint !== expected) throw new DocxNoteCitationError('La note a changé pendant la vérification.', 409);
      if (!fingerprint) throw new DocxNoteCitationError('Note native introuvable.', 404);
      const copies = [...fingerprints].filter(([key, value]) => key.startsWith(type + ':') && value === fingerprint).length;
      const note = { part: 'body' as const, type, id, fingerprint, copies };
      for (const source of sources) {
        if (!source.documentPath) continue;
        const file = await sourceFile(target.root, source.documentPath);
        if (!checked.has(file)) checked.set(file, hash(await readFile(file)));
        if (checked.get(file) !== source.fingerprint) throw new DocxNoteCitationError('Pièce source modifiée depuis sa vérification.', 409);
      }
      const matches = entries.filter((entry) => entry.note.type === type && entry.note.fingerprint === fingerprint);
      const existing = matches.find((entry) => entry.ids.includes(id)) ?? (copies === 1 && matches.length === 1 ? matches[0] : undefined);
      const merged = mergeSources(existing?.sources ?? [], sources);
      const next = { note, ids: [...new Set([...(existing?.ids ?? []), id])], sources: merged };
      if (existing) entries[entries.indexOf(existing)] = next;
      else entries.push(next);
      const result = output(note, sourceMetadata(merged), copies > 1 || merged.some((source) => source.ambiguous) ? 'ambiguous' : merged.length ? 'verified' : 'ordinary');
      if (report) {
        const unchanged = JSON.stringify(existing) === JSON.stringify(next);
        const replaced = sources.some(source => {
          const previous = existing?.sources.find(item => item.id === source.id);
          return previous && (previous.requestedDate !== source.requestedDate
            || (source.documentPath && JSON.stringify(previous) !== JSON.stringify(source)));
        });
        const source = sources.find(item => item.ambiguous) ?? sources[0];
        results.push({ ...result, unchanged, replaced, source: sourceMetadata([source])[0], contextMiss });
      } else results.push(result);
    }
    if (results.every(result => result.unchanged)) return results;
    const serialized = JSON.stringify({ version: 1, documentPath: target.relativeFile, notes: entries });
    if (Buffer.byteLength(serialized) > MAX_RECORD_BYTES) throw new DocxNoteCitationError('Registre des notes trop volumineux.', 413);
    const temporary = `${target.record}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, serialized, { mode: 0o600, flag: 'wx' });
      await rename(temporary, target.record);
    } finally { await rm(temporary, { force: true }); }
    return results;
  });
}

export async function writeDocxNoteCitations(project: string, filename: string, type: NoteType, id: number, sourcesInput: unknown, expectedFingerprint?: string) {
  const sources = validateSources(sourcesInput);
  return (await saveLinks(await location(project, filename, true), [{ type, id, sources, fingerprint: expectedFingerprint }]))[0];
}

async function prepareDocxNoteLegal(project: string, reference: string, passages: string[], readSource?: SourceConnectors['source'], requestedDate?: string) {
  if (!readSource) throw new DocxNoteCitationError('Lecture juridique indisponible.', 503, 'Cannot read official texts.');
  if (!/^(?:(?:LEGIARTI|JURITEXT|CETATEXT|CONSTEXT)\d{12}|[0-9a-f]{24})$/.test(reference)) throw new DocxNoteCitationError('Identifiant juridique invalide.', 400, 'Invalid legal_id. Check the ID.');
  const info = await readSource(project, reference);
  if (!info || info.kind === 'piece') throw new DocxNoteCitationError('Texte officiel indisponible.', 422, 'No official text was found for this legal_id. Check the ID.');
  const result = resolveLegalNoteSource({
    kind: info.kind === 'texte' ? 'article' : 'case', id: reference, title: info.title, text: info.text,
    quotes: passages.map((quote) => ({ quote })), completeness: 'complete', sourceOrigin: 'tool-result', requestedDate,
    validFrom: info.validity?.from, validTo: info.validity?.to ?? undefined,
  });
  if (!result.source.quotes.length) throw new DocxNoteCitationError('Extrait introuvable dans la source juridique.', 422, 'Quote not found. Copy quote word for word from the source.');
  return [result.source];
}

export async function linkDocxNoteLegal(project: string, filename: string, type: NoteType, number: number, reference: string, quotes: string | string[], readSource: SourceConnectors['source'], requestedDate?: string) {
  return (await linkDocxNoteSources(project, filename, [{ type, note: number, legal_id: reference, quotes: typeof quotes === 'string' ? [quotes] : quotes, date: requestedDate }], readSource))[0];
}

export async function linkDocxNotePiece(project: string, filename: string, type: NoteType, number: number, piece: { reference: string; quote: string; context?: string }) {
  return (await linkDocxNoteSources(project, filename, [{ type, note: number, piece: piece.reference, quote: piece.quote, context: piece.context }]))[0];
}

async function prepareDocxNoteSpreadsheet(project: string, piece: { reference: string; sheet: string; cell: string; quote: string }) {
  const invalidCell = new DocxNoteCitationError('Adresse de cellule invalide.', 422, 'cell address is invalid. Use the A1 format.');
  if (piece.cell.includes(':') || piece.cell.length > 50) throw invalidCell;
  const resolved = await resolveSpreadsheetNoteSource({ project, reference: piece.reference, sheet: piece.sheet, range: piece.cell })
    .catch(error => { throw error instanceof InvalidCellError ? invalidCell : error; });
  if (!resolved.cells.length) throw new DocxNoteCitationError('Feuille introuvable.', 422, 'sheet was not found.');
  if (resolved.status !== 'verified' || !resolved.cells[0].value) throw new DocxNoteCitationError('Cellule vide.', 422, 'cell is empty.');
  if (resolved.cells[0].value !== piece.quote) throw new DocxNoteCitationError('Valeur différente de l’extrait.', 422, 'The cell value differs from quote.');
  const source: DocxNoteCitationSource = {
    id: hash(`${resolved.reference}\0${resolved.fingerprint}\0${resolved.sheet}\0${resolved.cells[0].address}`),
    kind: 'xlsx', reference: resolved.reference, fingerprint: resolved.fingerprint,
    provenance: 'Cellule vérifiée dans le classeur du dossier.', completeness: 'complete', documentPath: resolved.reference,
    quotes: [{ quote: piece.quote, start: 0, end: piece.quote.length, sheet: resolved.sheet, cell: resolved.cells[0].address }],
  };
  return [source];
}

export async function linkDocxNoteSources(project: string, filename: string, input: unknown, readSource?: SourceConnectors['source'], batch = true, english = false) {
  if (!Array.isArray(input) || !input.length || input.length > 100) throw new DocxNoteCitationError('Le lot doit contenir de 1 à 100 liaisons.', 400, 'Specify 1 to 100 entries in links.');
  if (!filename.toLowerCase().endsWith('.docx')) throw new DocxNoteCitationError('Document DOCX requis.', 403, 'document must be a DOCX file.');
  const target = await location(project, filename, true);
  const archive = await loadArchive(target.file);
  const xml = await archive.file('word/document.xml')?.async('string');
  if (!xml) throw new DocxNoteCitationError('Document Word illisible.', 400, 'Cannot read document as a DOCX file.');
  const document = parseXml(xml);
  const ids = (type: NoteType) => [...new Set([...document.getElementsByTagNameNS(WORD_NAMESPACE, type + 'Reference')]
    .map((element) => Number(element.getAttributeNS(WORD_NAMESPACE, 'id'))))];
  const numbers = { footnote: ids('footnote'), endnote: ids('endnote') };
  const fingerprints = await noteFingerprints(archive, ['footnote', 'endnote']);
  const groups = new Map<string, PreparedSourceLink>();
  const official = new Map<string, ReturnType<SourceConnectors['source']>>();
  const lookup = readSource && ((root: string, id: string) => {
    if (!official.has(id)) official.set(id, readSource(root, id));
    return official.get(id)!;
  });
  const links = input as DocxNoteSourceLink[];
  for (const [index, raw] of links.entries()) {
    try {
      if (!raw || typeof raw !== 'object' || !Number.isSafeInteger(raw.note) || raw.note < 1
        || (raw.type !== undefined && raw.type !== 'footnote' && raw.type !== 'endnote')) throw new DocxNoteCitationError('Numéro ou type de note invalide.', 400, 'Use a positive integer for note. Set type to footnote or endnote.');
      const legal = typeof raw.legal_id === 'string' && raw.legal_id.length > 0;
      const piece = typeof raw.piece === 'string' && raw.piece.length > 0;
      if (legal && piece) throw new DocxNoteCitationError('Choisissez une seule source.', 400, 'Do not use piece and legal_id together.');
      if ((!legal && !piece) || (raw.legal_id !== undefined && !legal) || (raw.piece !== undefined && !piece)) throw new DocxNoteCitationError('Indiquez une seule source : legal_id ou piece.', 400, 'Specify piece or legal_id.');
      if (raw.quote !== undefined && raw.quotes !== undefined) throw new DocxNoteCitationError('Utilisez quote ou quotes, pas les deux.', 400, 'Do not use quote and quotes together.');
      const quotes = raw.quotes ?? (raw.quote === undefined ? [] : [raw.quote]);
      if (!Array.isArray(quotes) || !quotes.length || quotes.length > 100 || quotes.some((quote) => typeof quote !== 'string' || !quote.trim() || quote.length > 8000)) {
        throw new DocxNoteCitationError('Chaque liaison doit contenir de 1 à 100 extraits valides.', 400, 'Specify a nonempty quote or 1 to 100 quotes. Use at most 8000 characters per quote.');
      }
      if (raw.context !== undefined && (!piece || typeof raw.context !== 'string' || raw.context.length > 8000)) throw new DocxNoteCitationError('context ne convient qu’à une pièce.', 400, 'Use context only with piece. Use at most 8000 characters.');
      if (raw.date !== undefined && (!legal || typeof raw.date !== 'string' || !validDate(raw.date))) throw new DocxNoteCitationError('date doit être une date ISO d’une source juridique.', 400, 'Use date only with legal_id. Use YYYY-MM-DD.');
      if ((raw.sheet !== undefined || raw.cell !== undefined) && (!piece || typeof raw.sheet !== 'string' || !raw.sheet || typeof raw.cell !== 'string' || !raw.cell || quotes.length !== 1)) {
        throw new DocxNoteCitationError('sheet et cell exigent une pièce Excel et un seul extrait.', 400, 'Specify sheet and cell together with an .xlsx piece and one quote.');
      }
      const extension = piece ? path.extname(raw.piece!).toLowerCase() : '';
      if (extension === '.xlsx' && !raw.sheet) throw new DocxNoteCitationError('Feuille et cellule requises.', 400, 'Specify sheet and cell for an .xlsx piece.');
      if (piece && (!['.pdf', '.docx', '.txt', '.md', '.csv', '.json', '.xlsx'].includes(extension) || (raw.sheet && extension !== '.xlsx'))) {
        throw new DocxNoteCitationError('Format de pièce non pris en charge.', 400, 'Use a PDF, DOCX, TXT, MD, CSV, JSON or XLSX file for piece. Use sheet and cell only for XLSX.');
      }
      const type = raw.type ?? 'footnote';
      const id = numbers[type][raw.note - 1];
      const key = `${type}:${id}`;
      const fingerprint = fingerprints.get(key);
      if (!fingerprint) throw new DocxNoteCitationError(`La note ${raw.note} n’existe pas.`, 404, `${type} ${raw.note} was not found in document.`);
      let contextMiss = false;
      let sources: DocxNoteCitationSource[];
      if (legal) sources = await prepareDocxNoteLegal(project, raw.legal_id!, quotes, lookup, raw.date);
      else if (raw.sheet) sources = await prepareDocxNoteSpreadsheet(project, { reference: raw.piece!, sheet: raw.sheet, cell: raw.cell!, quote: quotes[0] });
      else {
        const results = await resolvePieceNoteSources({ project, reference: raw.piece!, quotes: quotes.map((quote) => ({ quote, context: raw.context })) });
        if (results.some((result) => result.status === 'stale' || !result.source.quotes.length)) throw new DocxNoteCitationError('Extrait introuvable mot pour mot dans la pièce.', 422, 'Quote not found. Copy quote word for word from the source.');
        contextMiss = results.some(result => result.contextMiss);
        sources = results.map((result) => result.source);
      }
      const groupKey = english ? String(index) : key;
      const group = groups.get(groupKey);
      if (group) group.sources.push(...sources);
      else groups.set(groupKey, { type, id, fingerprint, sources, contextMiss });
    } catch (error) {
      const failure = error instanceof PieceLocationError ? new DocxNoteCitationError(error.message, 422, 'piece must be in the case folder.')
        : error instanceof DocxNoteCitationError ? error
        : typeof raw?.piece === 'string' && (error as NodeJS.ErrnoException)?.code === 'ENOENT'
          ? missingFile('piece', raw.piece)
          : new DocxNoteCitationError('Enregistrement de la liaison impossible.', 422);
      if (!batch) throw failure;
      throw new DocxNoteCitationError(`Liaison ${index + 1} : ${failure.message}`, failure.status, `links[${index}]: ${failure.english} Nothing was saved.`);
    }
  }
  return saveLinks(target, [...groups.values()], english);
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
        quotes: [...new Set(source.quotes.map(({ quote }) => quote))].map((quote) => ({ quote })),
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
      const result = await resolveSpreadsheetNoteSource({
        project, reference: source.documentPath ?? source.reference, sheet: quote.sheet, range: quote.cell, fingerprint: source.fingerprint,
      });
      return { kind: 'spreadsheet', result: result.status === 'verified' && (result.cells.length !== 1 || result.cells[0].address !== quote.cell.toUpperCase() || result.cells[0].value !== quote.quote)
        ? { ...result, status: 'unavailable' }
        : result };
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
