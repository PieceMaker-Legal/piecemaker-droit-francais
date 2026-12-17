import { authenticatedFetch } from '@/shared/api';

type CitationSource = {
  title: string;
  source: string;
  sourceOrigin?: 'decision-cache';
  citation: {
    ref: number;
    kind?: 'case' | 'article' | 'document' | 'code';
    decision_id?: string;
    article_id?: string;
    doc_id?: string;
    verified?: boolean;
    quotes: Array<{
      quote: string;
      page?: number | string;
      sheet?: string;
      cell?: string;
      verification?: { verified: boolean };
    }>;
  };
  ranges: Array<{ start: number; end: number; quoteIndex: number }>;
};

export async function fetchCitationSource(token: string, signal: AbortSignal): Promise<CitationSource> {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error('Référence de citation invalide.');
  const response = await authenticatedFetch(`/api/piecemaker/citations/${token}`, { signal });
  if (!response.ok) throw new Error('La source de cette citation est indisponible.');
  return response.json();
}

export async function fetchLegifranceBlocks(token: string, signal: AbortSignal): Promise<string[] | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  return loadBlocks(`/api/piecemaker/citations/${token}/legifrance`, signal);
}

export async function fetchLegifranceText(id: string, signal: AbortSignal) {
  return await loadBlocks(`/api/piecemaker/legifrance/${encodeURIComponent(id)}`, signal) ?? [];
}

async function loadBlocks(path: string, signal: AbortSignal) {
  const response = await authenticatedFetch(path, { signal });
  if (!response.ok) return null;
  const body = await response.json() as { blocks?: unknown };
  if (!Array.isArray(body.blocks)) return null;
  const blocks = body.blocks.filter((block): block is string => typeof block === 'string' && block.length > 0);
  return blocks.length ? blocks : null;
}
