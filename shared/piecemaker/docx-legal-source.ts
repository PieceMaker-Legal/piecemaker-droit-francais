import type { DocxNoteCitationSource } from './docx-note-citations.js';

export type LegalNoteSourceResult = {
  status: 'verified' | 'ambiguous' | 'partial' | 'cached-later' | 'stale' | 'unavailable';
  source: DocxNoteCitationSource;
  text?: string;
  matches: Array<{ start: number; end: number; quote: string }>;
};
