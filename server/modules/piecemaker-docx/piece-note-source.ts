import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import { DOMParser } from '@xmldom/xmldom';
import JSZip from 'jszip';

import type { DocxNoteCitationSource } from '../../../shared/piecemaker/docx-note-citations.js';
import type { PieceNoteSourceResult } from '../../../shared/piecemaker/docx-note-source.js';

import { PieceLocationError } from './docx-document-errors.js';

const MAX_SOURCE_BYTES = 100 * 1024 * 1024;
const WORD_NAMESPACE = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const require = createRequire(import.meta.url);
const { locateQuote, verifyQuoteAgainstSource } = require('../../piecemaker/vendor/piecemaker-plugin/scripts/lib/verify-citations.cjs') as {
  locateQuote(source: string, quote: string): { start: number; end: number } | null;
  verifyQuoteAgainstSource(source: string, quote: string): { verified: boolean };
};

export type { PieceNoteSourceResult } from '../../../shared/piecemaker/docx-note-source.js';

type Input = { project: string; reference: string; quote: string; context?: string };
type Passage = { text: string; location: Omit<PieceNoteSourceResult['locations'][number], 'start' | 'end'> };
type PdfDocument = { numPages: number; getPage(page: number): Promise<{ getTextContent(): Promise<{ items: Array<{ str?: unknown }> }> }> };
type PdfLoadingTask = { promise: Promise<PdfDocument>; destroy(): Promise<void> };

function digest(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function within(root: string, file: string) {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function quoteLocations(source: string, quote: string) {
  const locations: Array<{ start: number; end: number }> = [];
  let offset = 0;
  while (offset < source.length) {
    const location = locateQuote(source.slice(offset), quote);
    if (!location) break;
    const start = offset + location.start;
    const end = offset + location.end;
    locations.push({ start, end });
    offset = Math.max(start + 1, end);
  }
  return locations;
}

function docxPassages(xml: string): Passage[] {
  const document = new DOMParser({ errorHandler: (level, message) => { if (level !== 'warning') throw new Error(message); } }).parseFromString(xml, 'application/xml');
  const paragraphs = Array.from(document.getElementsByTagNameNS(WORD_NAMESPACE, 'p'));
  return paragraphs.map((paragraph, paragraphIndex) => {
    const text = Array.from(paragraph.getElementsByTagNameNS(WORD_NAMESPACE, 't')).map((node) => node.textContent ?? '').join('');
    const cellNode = paragraph.parentNode?.localName === 'tc' ? paragraph.parentNode : undefined;
    const rowNode = cellNode?.parentNode;
    const tableNode = rowNode?.parentNode;
    const cell = cellNode && rowNode && tableNode
      ? `${Array.from(tableNode.childNodes).filter((node) => node.nodeType === 1).indexOf(rowNode)}:${Array.from(rowNode.childNodes).filter((node) => node.nodeType === 1).indexOf(cellNode)}`
      : undefined;
    return { text, location: { paragraph: paragraphIndex + 1, ...(cell ? { cell } : {}) } };
  });
}

async function passages(extension: string, bytes: Buffer): Promise<Passage[]> {
  if (['.txt', '.md', '.csv', '.json'].includes(extension)) return [{ text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), location: {} }];
  if (extension === '.docx') {
    const archive = await JSZip.loadAsync(bytes);
    const document = archive.file('word/document.xml');
    if (!document) return [];
    return docxPassages(await document.async('string'));
  }
  if (extension === '.pdf') {
    const pdfModule = 'pdfjs-dist/legacy/build/pdf.mjs';
    const pdfjs = await import(pdfModule) as { getDocument(options: { data: Uint8Array; standardFontDataUrl: string }): PdfLoadingTask };
    const fontDirectory = path.resolve(path.dirname(require.resolve(pdfModule)), '../../standard_fonts') + path.sep;
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes), standardFontDataUrl: fontDirectory });
    const pdf = await loadingTask.promise;
    if (pdf.numPages > 500) throw new Error('PDF trop long pour la vérification.');
    const result: Passage[] = [];
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const items = (await page.getTextContent()).items;
        result.push({ text: items.flatMap((item) => 'str' in item && typeof item.str === 'string' ? [item.str] : []).join(' '), location: { page: pageNumber } });
      }
    } finally {
      await loadingTask.destroy();
    }
    return result;
  }
  return [];
}

export async function resolvePieceNoteSources(input: { project: string; reference: string; quotes: Array<{ quote: string; context?: string }> }): Promise<Array<PieceNoteSourceResult & { contextMiss?: boolean }>> {
  if (typeof input.reference !== 'string' || input.reference.length > 4096 || !Array.isArray(input.quotes) || !input.quotes.length || input.quotes.length > 100
    || input.quotes.some(({ quote, context }) => typeof quote !== 'string' || !quote || quote.length > 8000 || (context !== undefined && (typeof context !== 'string' || context.length > 8000)))) {
    throw new Error('Référence de pièce ou extrait invalide.');
  }
  const root = await realpath(input.project);
  if (!input.reference || path.isAbsolute(input.reference)) throw new PieceLocationError('Référence de pièce invalide.');
  const resolved = path.resolve(root, input.reference);
  if (!within(root, resolved)) throw new PieceLocationError('Pièce hors du dossier.');
  const file = await realpath(resolved);
  if (!within(root, file) || !(await stat(file)).isFile()) throw new PieceLocationError('Pièce hors du dossier.');
  const metadata = await stat(file);
  if (metadata.size > MAX_SOURCE_BYTES) throw new Error('Pièce trop volumineuse.');
  const bytes = await readFile(file);
  const extension = path.extname(file).toLowerCase();
  const fingerprint = digest(bytes);
  const locations = await passages(extension, bytes);
  return input.quotes.map(({ quote, context }) => {
    const baseSource = {
      id: digest(`${path.relative(root, file)}\0${fingerprint}\0${quote}`),
      kind: extension === '.pdf' ? 'pdf' as const : extension === '.docx' ? 'docx' as const : 'text' as const,
      reference: path.relative(root, file),
      fingerprint,
      provenance: 'Pièce conservée dans le dossier ouvert.',
      completeness: 'complete' as const,
      documentPath: path.relative(root, file),
      ...(context ? { context } : {}),
    };
    const candidates = locations.flatMap((passage) => quoteLocations(passage.text, quote)
      .map((location) => ({ ...passage, location: { ...passage.location, ...location } })));
    if (!candidates.length || !verifyQuoteAgainstSource(candidates[0].text, quote).verified) {
      return { status: 'stale', source: { ...baseSource, quotes: [] }, locations: [] };
    }
    const filtered = context ? candidates.filter((candidate) => {
      const window = candidate.text.slice(Math.max(0, candidate.location.start - context.length), candidate.location.end + context.length);
      return window.includes(context);
    }) : candidates;
    const matches = filtered.length ? filtered : candidates;
    const source: DocxNoteCitationSource = {
      ...baseSource,
      quotes: matches.map((candidate) => ({ quote, start: candidate.location.start, end: candidate.location.end, ...(candidate.location.page ? { page: candidate.location.page } : {}), ...(candidate.location.cell ? { cell: candidate.location.cell } : {}) })),
    };
    return {
      ...(context && !filtered.length ? { contextMiss: true } : {}),
      status: matches.length === 1 ? 'verified' : 'ambiguous',
      source: { ...source, ambiguous: matches.length > 1 },
      excerpt: matches.length === 1 ? matches[0].text : undefined,
      locations: matches.map((candidate) => candidate.location),
    };
  });
}

export async function resolvePieceNoteSource(input: Input): Promise<PieceNoteSourceResult> {
  return (await resolvePieceNoteSources({ project: input.project, reference: input.reference, quotes: [{ quote: input.quote, ...(input.context ? { context: input.context } : {}) }] }))[0];
}
