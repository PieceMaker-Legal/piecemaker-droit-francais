import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';

import { resolvePieceRef } from '@/piecemaker/chat/fileRef';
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

export function PieceNoteSource(props: Props) {
  return <PieceReader key={JSON.stringify([props.projectId, props.result.source.id, props.result.status])} {...props} />;
}

function PieceReader({ projectId, result, onClose }: Props) {
  const { source, status } = result;
  const path = source.documentPath ?? source.reference;
  const quote = source.quotes[0]?.quote;
  const converted = status === 'verified' && quote && /\.md$/i.test(path);
  const [original, setOriginal] = useState<string | null>();
  const showExcerpt = useCallback(() => setOriginal(null), []);
  useEffect(() => {
    if (!converted) return;
    let active = true;
    void resolvePieceRef(path, projectId).then((file) => {
      if (active) setOriginal(file && /\.pdf$/i.test(file) ? file : null);
    });
    return () => { active = false; };
  }, [converted, path, projectId]);
  if (converted && original === undefined) return <p role="status" className="p-4 text-sm">Recherche du PDF original…</p>;
  const pdf = source.kind === 'pdf' ? path : original;
  if (pdf && status === 'verified' && quote) {
    return <PdfPassageViewer
      file={{ name: pdf.split(/[\\/]/).at(-1) ?? pdf, path: pdf }}
      projectId={projectId}
      passage={{ quote, page: result.locations[0]?.page, nonce: 0 }}
      onUnavailable={converted ? showExcerpt : undefined}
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
