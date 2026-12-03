export type DocxNoteCitationSource = {
  id: string;
  kind: 'case' | 'article' | 'document' | 'code' | 'pdf' | 'docx' | 'xlsx' | 'text';
  reference: string;
  fingerprint: string;
  provenance: string;
  completeness: 'complete' | 'partial';
  context?: string;
  documentPath?: string;
  ambiguous?: boolean;
  quotes: Array<{
    quote: string;
    start: number;
    end: number;
    page?: number;
    sheet?: string;
    cell?: string;
  }>;
};

export type DocxNoteCitation = {
  status: 'ordinary' | 'verified' | 'ambiguous' | 'stale' | 'unavailable';
  note?: { part: 'body'; type: 'footnote' | 'endnote'; id: number; fingerprint: string };
  sources: DocxNoteCitationSource[];
};
