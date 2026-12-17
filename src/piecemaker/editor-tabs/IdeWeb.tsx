import { ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { fetchLegifranceText } from '@/piecemaker/citations/api';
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

export function IdeWebPanel({ web }: { web: IdeWeb }) {
  const { url } = web;
  const legifrance = /^(www\.)?legifrance\.gouv\.fr$/.test(url.hostname);
  const id = url.pathname.match(/\/((?:LEGIARTI|JURITEXT|CETATEXT)\d{12})(?:\/|$)/)?.[1];
  return <section data-ide-web role="tabpanel" aria-label="Web" hidden={!web.active} className="min-h-0 flex-1 flex-col">
    <header className="flex items-center gap-2 border-b px-3 py-2 text-xs">
      <a href={url.href} target="_blank" rel="noopener noreferrer" title={url.href} aria-label="Ouvrir dans le navigateur"
        className="flex min-w-0 flex-1 items-center gap-1"><span className="truncate">{url.host}</span><ExternalLink size={14} className="shrink-0" /></a>
      <button type="button" aria-label="Fermer le site" onClick={web.close}><X size={16} /></button>
    </header>
    {legifrance ? id ? <LegifranceText key={id} id={id} /> : <p className="p-4 text-sm">Légifrance refuse l’affichage intégré de cette page. Ouvrez le lien ci-dessus.</p>
      : <iframe title={url.host} src={url.href} sandbox="allow-scripts" referrerPolicy="no-referrer" className="min-h-0 w-full flex-1 border-0 bg-white" />}
  </section>;
}
