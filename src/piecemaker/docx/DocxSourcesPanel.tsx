import { useEffect, useState } from 'react';

import { LegalNoteSource } from '@/piecemaker/citations/LegalNoteSource';
import { PieceNoteSource } from '@/piecemaker/citations/PieceNoteSource';
import { SpreadsheetNoteSource } from '@/piecemaker/citations/SpreadsheetNoteSource';
import { authenticatedFetch } from '@/shared/api';

import type { DocxNoteCitation } from '../../../shared/piecemaker/docx-note-citations';
import type { DocxNoteSourceResult } from '../../../shared/piecemaker/docx-note-source-result';

type NoteTarget = { type: 'footnote' | 'endnote'; id: number };
type Props = { projectId: string; path: string; note: NoteTarget; onClose: () => void };
type CitationState = { key: string; value?: DocxNoteCitation; error?: boolean };
type SourceState = { key: string; value?: DocxNoteSourceResult; error?: boolean };

function requestUrl(projectId: string, path: string, note: NoteTarget, sourceId?: string) {
  const query = new URLSearchParams({ projectId, path, type: note.type, id: String(note.id) });
  if (sourceId) query.set('sourceId', sourceId);
  return `/api/piecemaker/docx-note-citations?${query}`;
}

export function DocxSourcesPanel({ projectId, path, note, onClose }: Props) {
  const key = `${projectId}\0${path}\0${note.type}\0${note.id}`;
  const [citation, setCitation] = useState<CitationState>({ key });
  const [selection, setSelection] = useState<{ key: string; sourceId: string } | null>(null);
  const [source, setSource] = useState<SourceState>({ key: '' });
  const citationValue = citation.key === key ? citation.value : undefined;
  const selectedSourceId = selection?.key === key
    ? selection.sourceId
    : citationValue?.sources.length === 1 ? citationValue.sources[0].id : '';
  const sourceKey = `${key}\0${selectedSourceId}`;
  const sourceValue = source.key === sourceKey ? source.value : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void authenticatedFetch(requestUrl(projectId, path, note), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('La note Word est indisponible.');
        setCitation({ key, value: await response.json() as DocxNoteCitation });
      })
      .catch(() => { if (!controller.signal.aborted) setCitation({ key, error: true }); });
    return () => controller.abort();
  }, [key, projectId, path, note]);

  useEffect(() => {
    if (!selectedSourceId || !citationValue) return undefined;
    const controller = new AbortController();
    void authenticatedFetch(requestUrl(projectId, path, note, selectedSourceId), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('La source citée est indisponible.');
        setSource({ key: sourceKey, value: await response.json() as DocxNoteSourceResult });
      })
      .catch(() => { if (!controller.signal.aborted) setSource({ key: sourceKey, error: true }); });
    return () => controller.abort();
  }, [citationValue, key, note, path, projectId, selectedSourceId, sourceKey]);

  if (citation.key !== key) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm">Chargement des sources…</aside>;
  if (citation.error) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm"><button type="button" className="mb-3 self-end" onClick={onClose}>Fermer</button><p role="status">La note Word est indisponible.</p></aside>;
  if (!citationValue) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm">Chargement des sources…</aside>;
  if (!citationValue.sources.length) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm"><button type="button" className="mb-3 self-end" onClick={onClose}>Fermer</button><p role="status">{citationValue.status === 'ordinary' ? 'Aucune source associée à cette note.' : 'La note ou ses sources sont indisponibles.'}</p></aside>;

  return <section aria-label="Sources de la note" className="flex h-full min-w-0 flex-col">
    {citationValue.sources.length > 1 && <label className="border-b border-border p-3 text-xs">Source citée
      <select aria-label="Source citée" className="mt-1 block w-full rounded border border-border bg-background p-2 text-sm" value={selectedSourceId} onChange={(event) => setSelection({ key, sourceId: event.target.value })}>
        <option value="">Choisir une source</option>
        {citationValue.sources.map((entry) => <option key={entry.id} value={entry.id}>{entry.title ?? entry.reference}</option>)}
      </select>
    </label>}
    {citationValue.sources.length > 1 && !selectedSourceId
      ? <p role="status" className="p-4 text-sm">Choisissez la source à consulter.</p>
      : source.error && source.key === sourceKey
        ? <p role="status" className="p-4 text-sm">La source citée est indisponible.</p>
        : !sourceValue
          ? <p role="status" className="p-4 text-sm">Chargement de la source…</p>
          : sourceValue.kind === 'piece'
            ? <PieceNoteSource projectId={projectId} result={sourceValue.result} onClose={onClose} />
            : sourceValue.kind === 'legal'
              ? <LegalNoteSource result={sourceValue.result} onClose={onClose} />
              : sourceValue.kind === 'spreadsheet'
                ? <SpreadsheetNoteSource result={sourceValue.result} onClose={onClose} />
                : <div className="flex h-full flex-col p-4 text-sm"><button type="button" className="mb-3 self-end" onClick={onClose}>Fermer</button><p role="status">{sourceValue.message}</p></div>}
  </section>;
}
