import { X } from 'lucide-react';

import { Button } from '@/shared/ui';
import { PdfPassageViewer } from '@/piecemaker/citations/PdfPassageViewer';

import type { PieceNoteSourceResult } from '../../../shared/piecemaker/docx-note-source';

type Props = { projectId: string; result: PieceNoteSourceResult; onClose: () => void };

function quoteExcerpt(result: PieceNoteSourceResult) {
  const quote = result.source.quotes[0]?.quote;
  const location = result.locations[0];
  if (!quote || !result.excerpt || !location) return result.excerpt;
  const start = result.excerpt.indexOf(quote);
  if (start < 0) return result.excerpt;
  return <>{result.excerpt.slice(0, start)}<mark>{quote}</mark>{result.excerpt.slice(start + quote.length)}</>;
}

export function PieceNoteSource({ projectId, result, onClose }: Props) {
  if (result.source.kind === 'pdf' && result.status === 'verified' && result.source.reference) {
    return <PdfPassageViewer
      file={{ name: result.source.reference.split('/').at(-1) ?? result.source.reference, path: result.source.reference }}
      projectId={projectId}
      passage={{ quote: result.source.quotes[0].quote, page: result.locations[0].page, nonce: 0 }}
      isSidebar
      onClose={onClose}
    />;
  }

  return <aside aria-label="Pièce citée" className="flex h-full min-w-0 flex-col bg-background text-foreground">
    <header className="flex items-center gap-2 border-b border-border p-3">
      <h2 className="min-w-0 flex-1 truncate text-sm font-medium" title={result.source.reference}>{result.source.reference}</h2>
      <Button variant="ghost" size="icon" aria-label="Fermer la pièce" onClick={onClose}><X className="h-4 w-4" /></Button>
    </header>
    {result.status !== 'verified' && <p role="status" className="p-4 text-sm">{result.status === 'ambiguous' ? 'Plusieurs passages correspondent. Précisez le contexte.' : result.status === 'stale' ? 'Le passage ne correspond plus à la version de la pièce.' : 'La pièce ou le passage est indisponible.'}</p>}
    {result.status === 'verified' && <>
      <p className="px-4 pt-3 text-xs text-muted-foreground">{result.locations[0].cell ? `Cellule ${result.locations[0].cell}` : result.locations[0].paragraph ? `Paragraphe ${result.locations[0].paragraph}` : 'Texte vérifié'}</p>
      <pre aria-label="Passage vérifié" className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-4 text-sm">{quoteExcerpt(result)}</pre>
    </>}
  </aside>;
}
