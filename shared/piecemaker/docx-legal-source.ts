import type { DocxNoteCitationSource } from './docx-note-citations.js';

export type LegalNoteSourceResult = {
  status: 'verified' | 'ambiguous' | 'partial' | 'cached-later' | 'stale' | 'unavailable';
  quotePresence: 'found' | 'missing';
  scopeAssessment: 'not-assessed';
  validityAtRequestedDate: 'in-force' | 'out-of-force' | 'unknown';
  requestedDate?: string;
  source: DocxNoteCitationSource;
  text?: string;
  matches: Array<{ start: number; end: number; quote: string }>;
};
