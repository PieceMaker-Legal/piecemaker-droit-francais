export type ReviewProvider = { provider: 'claude' | 'codex' | 'mistral'; model: string };
export type ReviewKind = 'person' | 'company' | 'address' | 'phone' | 'email' | 'url' | 'iban' | 'siren' | 'other';
export type ReviewItem = {
  id: number;
  nodeId?: string;
  label: string;
  kind: ReviewKind;
  verdict: 'ok' | 'incertain' | 'type' | 'fusion' | 'doublon' | 'ajout' | 'ignorer';
  passage?: string;
  piece?: string;
};
export type ReviewReport = ReviewProvider & { documents: number; skipped: number; items: ReviewItem[]; revision: string; calls: number; cached: number };
export type ReviewPlan = {
  revision: string;
  documents: number;
  skipped: number;
  calls: number;
  terms: number;
  tokens: number;
  providers: ReviewProvider[];
  report?: ReviewReport;
};

export type ReviewState = {
  status: 'idle' | 'running' | 'choice' | 'done' | 'error' | 'empty';
  message: string;
  requestId?: string;
};
