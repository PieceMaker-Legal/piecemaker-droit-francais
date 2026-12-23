import express, { type Request, type Response } from 'express';

const SEARCH_URL = 'https://html.duckduckgo.com/html/';
const TIMEOUT_MS = 15_000;

export type WebResult = { title: string; url: string; snippet: string };

function text(html: string) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function target(href: string) {
  const raw = text(href);
  const link = new URL(raw, 'https://duckduckgo.com');
  const url = link.hostname.endsWith('duckduckgo.com') ? link.searchParams.get('uddg') : link.href;
  return url && /^https?:\/\//i.test(url) && URL.canParse(url) ? url : null;
}

export function resultsFromDuckDuckGoHtml(html: string): WebResult[] {
  const results: WebResult[] = [];
  for (const block of html.split(/class="result__a"/).slice(1)) {
    const link = block.match(/^[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    const url = link && target(link[1]);
    if (!url || results.some((result) => result.url === url)) continue;
    const snippet = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div)>/)?.[1] ?? '';
    results.push({ title: text(link[2]) || url, url, snippet: text(snippet) });
  }
  return results;
}

export async function searchWeb(query: string, fetchImpl: typeof fetch = fetch) {
  const response = await fetchImpl(`${SEARCH_URL}?${new URLSearchParams({ q: query, kl: 'fr-fr' })}`, {
    headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'fr-FR,fr;q=0.9' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error('Recherche web indisponible.');
  return resultsFromDuckDuckGoHtml(await response.text());
}

export function createWebSearchRouter(search = searchWeb) {
  const router = express.Router();
  router.get('/web/search', async (request: Request, response: Response) => {
    const query = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 300) : '';
    if (!query) {
      response.status(400).json({ error: 'Une recherche est requise.' });
      return;
    }
    try {
      response.json({ query, results: await search(query) });
    } catch (error) {
      response.status(502).json({ error: error instanceof Error ? error.message : 'Recherche web indisponible.' });
    }
  });
  return router;
}
