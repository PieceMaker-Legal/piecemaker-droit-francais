import { useEffect, useState } from 'react';

import { LegalNoteSource } from '@/piecemaker/citations/LegalNoteSource';
import { PieceNoteSource } from '@/piecemaker/citations/PieceNoteSource';
import { SpreadsheetNoteSource } from '@/piecemaker/citations/SpreadsheetNoteSource';
import { authenticatedFetch } from '@/shared/api';

import type { DocxNoteCitation, DocxNoteCitationOverview } from '../../../shared/piecemaker/docx-note-citations';
import type { DocxNoteSourceResult } from '../../../shared/piecemaker/docx-note-source-result';

type NoteTarget = { type: 'footnote' | 'endnote'; id: number };
type Props = { projectId: string; path: string; note?: NoteTarget; refreshKey?: string; onSelectNote?: (type: NoteTarget['type'], id: number, excerpt: string) => void; onClose: () => void };
type CitationState = { key: string; value?: DocxNoteCitation; error?: boolean };
type SourceState = { key: string; value?: DocxNoteSourceResult; error?: boolean };
type OverviewState = { key: string; value?: DocxNoteCitationOverview; error?: boolean };

function requestUrl(projectId: string, path: string, note?: NoteTarget, sourceId?: string, overview = false) {
  const query = new URLSearchParams({ projectId, path });
  if (note) {
    query.set('type', note.type);
    query.set('id', String(note.id));
  }
  if (sourceId) query.set('sourceId', sourceId);
  if (overview) query.set('overview', '1');
  return `/api/piecemaker/docx-note-citations?${query}`;
}

const STATUS = { vert: 'Sources vérifiées', jaune: 'À vérifier', rouge: 'Source absente ou invalide' } as const;

export function DocxSourcesPanel({ projectId, path, note, refreshKey = '', onSelectNote, onClose }: Props) {
  const [selectedNote, setSelectedNote] = useState<NoteTarget | null>(note ?? null);
  useEffect(() => { setSelectedNote(note ?? null); }, [note]);
  const key = `${projectId}\0${path}\0${refreshKey}`;
  const noteKey = selectedNote ? `${key}\0${selectedNote.type}\0${selectedNote.id}` : '';
  const [citation, setCitation] = useState<CitationState>({ key: '' });
  const [selection, setSelection] = useState<{ key: string; sourceId: string } | null>(null);
  const [source, setSource] = useState<SourceState>({ key: '' });
  const [overview, setOverview] = useState<OverviewState>({ key: '' });
  const citationValue = citation.key === noteKey ? citation.value : undefined;
  const selectedSourceId = selection?.key === noteKey
    ? selection.sourceId
    : citationValue?.sources.length === 1 ? citationValue.sources[0].id : '';
  const sourceKey = `${noteKey}\0${selectedSourceId}`;
  const sourceValue = source.key === sourceKey ? source.value : undefined;
  const overviewValue = overview.key === key ? overview.value : undefined;

  useEffect(() => {
    if (selectedNote) return undefined;
    const controller = new AbortController();
    void authenticatedFetch(requestUrl(projectId, path, undefined, undefined, true), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('La liste des sources est indisponible.');
        setOverview({ key, value: await response.json() as DocxNoteCitationOverview });
      })
      .catch(() => { if (!controller.signal.aborted) setOverview({ key, error: true }); });
    return () => controller.abort();
  }, [key, path, projectId, selectedNote]);

  useEffect(() => {
    if (!selectedNote) return undefined;
    const controller = new AbortController();
    void authenticatedFetch(requestUrl(projectId, path, selectedNote), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('La note Word est indisponible.');
        setCitation({ key: noteKey, value: await response.json() as DocxNoteCitation });
      })
      .catch(() => { if (!controller.signal.aborted) setCitation({ key: noteKey, error: true }); });
    return () => controller.abort();
  }, [key, noteKey, path, projectId, selectedNote]);

  useEffect(() => {
    if (!selectedNote || !selectedSourceId || !citationValue) return undefined;
    const controller = new AbortController();
    void authenticatedFetch(requestUrl(projectId, path, selectedNote, selectedSourceId), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('La source citée est indisponible.');
        setSource({ key: sourceKey, value: await response.json() as DocxNoteSourceResult });
      })
      .catch(() => { if (!controller.signal.aborted) setSource({ key: sourceKey, error: true }); });
    return () => controller.abort();
  }, [citationValue, key, noteKey, path, projectId, selectedNote, selectedSourceId, sourceKey]);

  if (!selectedNote) {
    if (overview.error && overview.key === key) return <aside aria-label="Sources du document" className="flex h-full flex-col p-4 text-sm"><button type="button" className="mb-3 self-end" onClick={onClose}>Fermer</button><p role="status">La liste des sources est indisponible.</p></aside>;
    if (!overviewValue) return <aside aria-label="Sources du document" className="flex h-full flex-col p-4 text-sm">Chargement des sources…</aside>;
    return <section aria-label="Sources du document" className="flex h-full min-w-0 flex-col overflow-auto">
      <header className="flex items-center justify-between border-b border-border p-3"><h2 className="text-sm font-semibold">Sources des notes</h2><button type="button" onClick={onClose}>Fermer</button></header>
      {overviewValue.notes.some((entry) => entry.status === 'vert') && <p role="note" className="border-b border-border px-3 py-2 text-xs text-muted-foreground">Vert confirme que le passage a été retrouvé dans la source liée et que la note n’a pas changé depuis sa liaison. Cela ne confirme ni la portée juridique ni la vigueur applicable.</p>}
      {!overviewValue.notes.length
        ? <p role="status" className="p-4 text-sm">Aucune note dans ce document.</p>
        : <ol className="divide-y divide-border">
          {overviewValue.notes.map((entry) => <li key={`${entry.type}:${entry.id}`}>
            <button type="button" className="block w-full p-3 text-left hover:bg-muted/50" onClick={() => {
              onSelectNote?.(entry.type, entry.id, entry.excerpt);
              setSelectedNote({ type: entry.type, id: entry.id });
            }}>
              <span className="flex items-center justify-between gap-3 text-sm font-medium"><span>{entry.type === 'footnote' ? 'Note' : 'Note de fin'} {entry.number}</span><span>{STATUS[entry.status]}</span></span>
              <span className="mt-1 block text-xs text-muted-foreground">{entry.excerpt || 'Aucun extrait avant l’appel de note.'}</span>
              {entry.status !== 'vert' && entry.explanation && <span className="mt-1 block text-xs">{entry.explanation}</span>}
              {!entry.sources.length
                ? <span className="mt-2 block text-xs text-muted-foreground">Aucune source associée</span>
                : entry.sources.map((item) => <span key={item.id} className="mt-2 block text-xs"><span className="font-medium">{item.title ?? item.reference}</span>{[...new Set(item.quotes.map(({ quote }) => quote))].map((quote) => <span key={quote} className="mt-0.5 block text-muted-foreground">{quote}</span>)}</span>)}
            </button>
          </li>)}
        </ol>}
    </section>;
  }

  const backToList = () => setSelectedNote(null);
  if (citation.error && citation.key === noteKey) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm"><div className="mb-3 flex justify-between"><button type="button" onClick={backToList}>Retour à la liste</button><button type="button" onClick={onClose}>Fermer</button></div><p role="status">La note Word est indisponible.</p></aside>;
  if (!citationValue) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm"><button type="button" className="mb-3 self-start" onClick={backToList}>Retour à la liste</button>Chargement des sources…</aside>;
  if (!citationValue.sources.length) return <aside aria-label="Sources de la note" className="flex h-full flex-col p-4 text-sm"><div className="mb-3 flex justify-between"><button type="button" onClick={backToList}>Retour à la liste</button><button type="button" onClick={onClose}>Fermer</button></div><p role="status">{citationValue.status === 'ordinary' ? 'Aucune source associée à cette note.' : 'La note ou ses sources sont indisponibles.'}</p></aside>;

  return <section aria-label="Sources de la note" className="flex h-full min-w-0 flex-col">
    <header className="flex items-center justify-between border-b border-border p-3 text-sm"><button type="button" onClick={backToList}>Retour à la liste</button><button type="button" onClick={onClose}>Fermer</button></header>
    {citationValue.sources.length > 1 && <label className="border-b border-border p-3 text-xs">Source citée
      <select aria-label="Source citée" className="mt-1 block w-full rounded border border-border bg-background p-2 text-sm" value={selectedSourceId} onChange={(event) => setSelection({ key: noteKey, sourceId: event.target.value })}>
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
                : <div className="flex h-full flex-col p-4 text-sm"><p role="status">{sourceValue.message}</p></div>}
  </section>;
}
