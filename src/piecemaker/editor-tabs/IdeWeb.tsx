import { ExternalLink, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { fetchLegifranceText } from '@/piecemaker/citations/api';
import { fetchWebSearch, type WebResult } from '@/piecemaker/editor-tabs/webSearchApi';
import type { IdeWeb } from '@/piecemaker/editor-tabs/useIdeWeb';

export function WebTab({ web }: { web: IdeWeb }) {
  return <button type="button" role="tab" aria-selected={web.active}
    className="shrink-0 rounded-md px-2 py-1 aria-selected:bg-muted" onClick={() => web.select(true)}>Web</button>;
}

function LegifranceText({ id }: { id: string }) {
  const [blocks, setBlocks] = useState<string[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchLegifranceText(id, controller.signal).then(setBlocks).catch(() => {
      if (!controller.signal.aborted) setBlocks([]);
    });
    return () => controller.abort();
  }, [id]);
  return <article className="min-h-0 flex-1 overflow-auto break-words p-4 text-sm leading-6">
    <h2 className="mb-3 font-medium">Légifrance · {id}</h2>
    {!blocks ? <p role="status">Chargement du texte officiel…</p> : blocks.length
      ? blocks.map((block, index) => <p className="mb-3" key={index}>{block}</p>)
      : <p>Texte indisponible. Utilisez le lien ci-dessus pour consulter Légifrance.</p>}
  </article>;
}

function SearchResults({ query, open }: { query: string; open: (href: string) => void }) {
  const [results, setResults] = useState<WebResult[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchWebSearch(query, controller.signal).then(setResults).catch(() => {
      if (!controller.signal.aborted) setResults([]);
    });
    return () => controller.abort();
  }, [query]);
  const external = `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
  return <div className="min-h-0 flex-1 overflow-auto p-3 text-sm">
    {!results ? <p role="status">Recherche…</p> : results.length ? <ol className="space-y-3">
      {results.map((result) => <li key={result.url}>
        <a href={result.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline"
          onClick={(event) => { if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); open(result.url); }}>{result.title}</a>
        <div className="truncate text-xs text-muted-foreground">{new URL(result.url).host}</div>
        {result.snippet && <p className="text-xs leading-5">{result.snippet}</p>}
      </li>)}
    </ol> : <p>Aucun résultat. <a href={external} target="_blank" rel="noopener noreferrer" className="text-primary underline">Chercher dans le navigateur</a></p>}
  </div>;
}

function WebPage({ url }: { url: URL }) {
  const legifrance = /^(www\.)?legifrance\.gouv\.fr$/.test(url.hostname);
  const id = url.pathname.match(/\/((?:LEGIARTI|JURITEXT|CETATEXT)\d{12})(?:\/|$)/)?.[1];
  return legifrance ? id ? <LegifranceText key={id} id={id} /> : <p className="p-4 text-sm">Légifrance refuse l’affichage intégré de cette page. Ouvrez le lien ci-dessus.</p>
    : <iframe title={url.host} src={url.href} sandbox="allow-scripts" referrerPolicy="no-referrer" className="min-h-0 w-full flex-1 border-0 bg-white" />;
}

export function IdeWebPanel({ web }: { web: IdeWeb }) {
  const { url, query } = web;
  const current = url?.href ?? query ?? '';
  return <section data-ide-web role="tabpanel" aria-label="Web" hidden={!web.active} className="min-h-0 flex-1 flex-col">
    <header className="flex items-center gap-2 border-b px-3 py-2 text-xs">
      <form role="search" className="flex min-w-0 flex-1 items-center gap-1 rounded-md border px-2 py-1"
        onSubmit={(event) => { event.preventDefault(); web.open(String(new FormData(event.currentTarget).get('q') ?? '')); }}>
        <Search size={14} className="shrink-0 text-muted-foreground" />
        <input key={current} name="q" type="search" defaultValue={current} placeholder="Rechercher ou saisir une adresse"
          aria-label="Rechercher ou saisir une adresse" autoFocus={!current} className="min-w-0 flex-1 bg-transparent outline-none" />
      </form>
      {url && <a href={url.href} target="_blank" rel="noopener noreferrer" title={url.href} aria-label="Ouvrir dans le navigateur"><ExternalLink size={14} /></a>}
      {current && <button type="button" aria-label="Fermer le site" onClick={web.close}><X size={16} /></button>}
    </header>
    {url ? <WebPage url={url} /> : query ? <SearchResults key={query} query={query} open={web.open} /> : null}
  </section>;
}
