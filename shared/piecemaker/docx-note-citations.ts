export type DocxNoteCitationSource = {
  id: string;
  kind: 'case' | 'article' | 'document' | 'code' | 'pdf' | 'docx' | 'xlsx' | 'text';
  reference: string;
  title?: string;
  fingerprint: string;
  provenance: string;
  completeness: 'complete' | 'partial';
  context?: string;
  validFrom?: string;
  validTo?: string;
  requestedDate?: string;
  officialUrl?: string;
  sourceOrigin?: 'tool-result' | 'decision-cache';
  text?: string;
  missingAnnexes?: string[];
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

export type DocxNoteSourceLink = {
  note: number;
  type?: 'footnote' | 'endnote';
  piece?: string;
  legal_id?: string;
  quote?: string;
  quotes?: string[];
  context?: string;
  sheet?: string;
  cell?: string;
  date?: string;
};

export type DocxNoteSourcesCompact = {
  counts: { vert: number; jaune: number; rouge: number };
  anomalies: Array<{ type: 'footnote' | 'endnote'; number: number; titre: string; statut: 'jaune' | 'rouge'; explication: string; cible?: string }>;
};

export type DocxNoteCitationOverview = {
  citations: Array<{
    title: string;
    quote?: string;
    type: 'footnote' | 'endnote';
    id: number;
    number: number;
    excerpt: string;
    explanation?: string;
    status: 'vert' | 'jaune' | 'rouge';
  }>;
};
