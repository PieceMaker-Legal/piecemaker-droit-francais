import type { LegalNoteSourceResult } from './docx-legal-source.js';
import type { PieceNoteSourceResult } from './docx-note-source.js';
import type { SpreadsheetNoteSourceResult } from './docx-spreadsheet-source.js';

export type DocxNoteSourceResult =
  | { kind: 'piece'; result: PieceNoteSourceResult }
  | { kind: 'legal'; result: LegalNoteSourceResult }
  | { kind: 'spreadsheet'; result: SpreadsheetNoteSourceResult }
  | { kind: 'unavailable'; message: string };
