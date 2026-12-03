import type { DocxNoteCitationSource } from './docx-note-citations.js';

export type PieceNoteSourceResult = {
  status: 'verified' | 'ambiguous' | 'stale' | 'unavailable';
  source: DocxNoteCitationSource;
  excerpt?: string;
  locations: Array<{ page?: number; paragraph?: number; cell?: string; start: number; end: number }>;
};
