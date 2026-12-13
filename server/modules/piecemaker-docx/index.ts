export { DocxDocumentConflictError, readDocxDocumentVersion, saveDocxDocument } from './docx-document.service.js';
export { DocxNoteCitationError, linkDocxNoteLegal, linkDocxNotePiece, readDocxSourcesVersion, readDocxNoteCitations, resolveDocxNoteSource, writeDocxNoteCitations } from './docx-note-citations.service.js';
export { resolvePieceNoteSource } from './piece-note-source.js';
export { resolveLegalNoteSource } from './legal-note-source.js';
export { resolveSpreadsheetNoteSource } from './spreadsheet-note-source.js';
export { DocxReviewError, readDocxViewerChoices, saveDocxViewerDocument, readDocxReview, readDocxSnapshot, runDocxReview, runDirectDocxReview } from './docx-review.service.js';
export type { DirectDocxRevision, DirectDocxReason } from './docx-review.service.js';
export { checkDocxSources, readDocxNoteCitationOverview } from './docx-sources-check.service.js';
