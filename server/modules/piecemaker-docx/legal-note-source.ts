import { createHash } from 'node:crypto';

import type { DocxNoteCitationSource } from '../../../shared/piecemaker/docx-note-citations.js';
import type { LegalNoteSourceResult } from '../../../shared/piecemaker/docx-legal-source.js';

const ARTICLE_ID = /^LEGIARTI\d{12}$/;
const DECISION_ID = /^(?:(?:JURITEXT|CETATEXT|CONSTEXT)\d{12}|[0-9a-f]{24})$/i;
const WORD = /[\p{L}\p{N}]+/gu;

type Input = {
  kind: 'article' | 'case';
  id: string;
  title: string;
  text?: string;
  quotes: Array<{ quote: string }>;
  completeness: 'complete' | 'partial';
  sourceOrigin?: 'tool-result' | 'decision-cache';
  validFrom?: string;
  validTo?: string;
  requestedDate?: string;
  requestedAnnexes?: string[];
  availableAnnexes?: string[];
};

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function quoteMatches(text: string, quote: string) {
  const words = quote.match(WORD) ?? [];
  if (!words.length) return [];
  const pattern = `(?<![\\p{L}\\p{N}])${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\p{P}]+')}(?![\\p{L}\\p{N}])`;
  return [...text.matchAll(new RegExp(pattern, 'giu'))].map((match) => {
    const start = match.index ?? 0;
    return { start, end: start + match[0].length, quote: match[0] };
  });
}

function officialUrl(id: string) {
  if (ARTICLE_ID.test(id)) return `https://www.legifrance.gouv.fr/codes/article_lc/${id}/`;
  if (/^JURITEXT\d{12}$/.test(id)) return `https://www.legifrance.gouv.fr/juri/id/${id}/`;
  if (/^CETATEXT\d{12}$/.test(id)) return `https://www.legifrance.gouv.fr/ceta/id/${id}/`;
  if (/^CONSTEXT\d{12}$/.test(id)) return `https://www.legifrance.gouv.fr/const/id/${id}/`;
  if (/^[0-9a-f]{24}$/i.test(id)) return `https://www.courdecassation.fr/decision/${id}`;
  return undefined;
}

function validityAtRequestedDate(input: Input) {
  if (!input.requestedDate) return 'unknown' as const;
  if (input.validTo && input.requestedDate >= input.validTo) return 'out-of-force' as const;
  if (!input.validFrom) return 'unknown' as const;
  return input.requestedDate < input.validFrom ? 'out-of-force' as const : 'in-force' as const;
}

export function resolveLegalNoteSource(input: Input): LegalNoteSourceResult {
  if (!['article', 'case'].includes(input.kind) || typeof input.title !== 'string' || !input.title
    || typeof input.id !== 'string' || (input.kind === 'article' ? !ARTICLE_ID.test(input.id) : !DECISION_ID.test(input.id))
    || !Array.isArray(input.quotes) || !input.quotes.length || input.quotes.length > 100
    || input.quotes.some((entry) => !entry || typeof entry.quote !== 'string' || !entry.quote || entry.quote.length > 8000)
    || !['complete', 'partial'].includes(input.completeness)
    || (input.text !== undefined && (typeof input.text !== 'string' || input.text.length > 20_000_000))
    || [input.validFrom, input.validTo, input.requestedDate].some((date) => date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date))
    || (input.sourceOrigin === 'decision-cache' && input.kind !== 'case')) throw new Error('Source juridique invalide.');
  const text = input.text ?? '';
  const missingAnnexes = (input.requestedAnnexes ?? []).filter((annex) => !(input.availableAnnexes ?? []).includes(annex));
  const quoteMatchesByInput = input.quotes.map((entry) => quoteMatches(text, entry.quote));
  const matches = quoteMatchesByInput.flat();
  const source: DocxNoteCitationSource = {
    id: digest(`${input.kind}\0${input.id}\0${digest(text)}`),
    kind: input.kind === 'article' ? 'article' : 'case',
    reference: input.id,
    title: input.title.slice(0, 1000),
    fingerprint: digest(text),
    provenance: input.sourceOrigin === 'decision-cache' ? 'Copie du cache juridique local.' : 'Copie officielle fournie dans la réponse lue.',
    completeness: input.completeness,
    ...(input.validFrom ? { validFrom: input.validFrom } : {}),
    ...(input.validTo ? { validTo: input.validTo } : {}),
    ...(input.requestedDate ? { requestedDate: input.requestedDate } : {}),
    ...(officialUrl(input.id) ? { officialUrl: officialUrl(input.id) } : {}),
    ...(input.sourceOrigin ? { sourceOrigin: input.sourceOrigin } : {}),
    ...(text ? { text } : {}),
    ...(missingAnnexes.length ? { missingAnnexes } : {}),
    quotes: matches.map((match) => ({ quote: match.quote, start: match.start, end: match.end })),
  };
  const details = {
    quotePresence: quoteMatchesByInput.every((quoteMatches) => quoteMatches.length) ? 'found' as const : 'missing' as const,
    scopeAssessment: 'not-assessed' as const,
    validityAtRequestedDate: validityAtRequestedDate(input),
    ...(input.requestedDate ? { requestedDate: input.requestedDate } : {}),
  };
  if (input.sourceOrigin === 'decision-cache') return { ...details, status: 'cached-later', source, ...(text ? { text } : {}), matches };
  if (!text || !quoteMatchesByInput.every((quoteMatches) => quoteMatches.length)) return { ...details, status: 'stale', source: { ...source, quotes: [] }, matches };
  if (matches.length > input.quotes.length) return { ...details, status: 'ambiguous', source: { ...source, ambiguous: true }, text, matches };
  if (input.completeness === 'partial' || missingAnnexes.length) return { ...details, status: 'partial', source, text, matches };
  return { ...details, status: 'verified', source, text, matches };
}
