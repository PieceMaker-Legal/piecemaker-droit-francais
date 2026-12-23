import { authenticatedFetch } from '@/shared/api';

export type WebResult = { title: string; url: string; snippet: string };

export async function fetchWebSearch(query: string, signal: AbortSignal): Promise<WebResult[]> {
  const response = await authenticatedFetch(`/api/piecemaker/web/search?q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) return [];
  const body = await response.json() as { results?: WebResult[] };
  return body.results ?? [];
}
