import type { ReactNode } from 'react';
import { X } from 'lucide-react';

import { Button } from '@/shared/ui';

import type { LegalNoteSourceResult } from '../../../shared/piecemaker/docx-legal-source';

type Props = { result: LegalNoteSourceResult; onClose: () => void };

function markedText(text: string, matches: LegalNoteSourceResult['matches']) {
  const parts: ReactNode[] = [];
  let offset = 0;
  for (const [index, match] of [...matches].sort((a, b) => a.start - b.start).entries()) {
    if (match.start < offset || match.end > text.length || match.end <= match.start) continue;
    parts.push(text.slice(offset, match.start));
    parts.push(<mark key={`${match.start}-${index}`}>{text.slice(match.start, match.end)}</mark>);
    offset = match.end;
  }
  parts.push(text.slice(offset));
  return parts;
}

export function LegalNoteSource({ result, onClose }: Props) {
  const source = result.source;
  const status = result.status === 'cached-later'
    ? 'Copie du cache consultable, mais non vérifiée dans la réponse lue.'
    : result.status === 'partial'
      ? 'Réponse partielle.'
      : result.status === 'ambiguous'
        ? 'Plusieurs passages correspondent.'
        : result.status === 'stale'
          ? 'Passage non retrouvé dans la copie.'
          : result.status === 'unavailable'
            ? 'Source indisponible.'
            : 'Passage vérifié dans la copie consultée.';

  return <aside aria-label="Source juridique citée" className="flex h-full min-w-0 flex-col bg-background text-foreground">
    <header className="flex items-center gap-2 border-b border-border p-3">
      <h2 className="min-w-0 flex-1 truncate text-sm font-medium">{source.title ?? source.reference}</h2>
      {source.officialUrl && <a href={source.officialUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label="Ouvrir la source officielle">↗</a>}
      <Button variant="ghost" size="icon" aria-label="Fermer la source" onClick={onClose}><X className="h-4 w-4" /></Button>
    </header>
    <p role="status" className="px-4 py-2 text-sm">{status}</p>
    {(source.validFrom || source.validTo || source.requestedDate) && <p className="px-4 pb-2 text-xs text-muted-foreground">
      {source.validFrom && `Version du ${source.validFrom}`}{source.validTo && ` · Fin exclue le ${source.validTo}`}{source.requestedDate && ` · Date recherchée : ${source.requestedDate}`}
    </p>}
    {source.requestedDate && <p className="px-4 pb-2 text-sm">{result.validityAtRequestedDate === 'out-of-force'
      ? 'Version hors vigueur à la date recherchée.' : result.validityAtRequestedDate === 'in-force'
        ? 'Version en vigueur à la date recherchée.' : 'Vigueur inconnue à la date recherchée.'}</p>}
    <p className="px-4 pb-2 text-xs text-muted-foreground">La vérification des extraits ne détermine pas leur portée juridique.</p>
    {source.missingAnnexes?.map((annex) => <p role="note" key={annex} className="px-4 pb-2 text-sm">Annexe absente : {annex}</p>)}
    {result.text && <pre aria-label="Texte source" className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-4 text-sm">{markedText(result.text, result.matches)}</pre>}
  </aside>;
}
