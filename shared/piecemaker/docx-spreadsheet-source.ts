export type SpreadsheetNoteSourceResult = {
  status: 'verified' | 'stale' | 'unavailable';
  reference: string;
  fingerprint: string;
  sheet: string;
  range: string;
  cells: Array<{ address: string; value: string | null; formula: boolean }>;
};
