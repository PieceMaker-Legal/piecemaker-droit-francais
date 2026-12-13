import { useCallback, useEffect, useState } from 'react';
import { DocxEditor } from '@eigenpal/docx-editor-react';
import fr from '@eigenpal/docx-editor-i18n/fr';
import { formatDate } from '@eigenpal/docx-editor-core/utils/comments';

import { EditCardUI } from '@/modules/docx-review/EditCardUI';
import { docxReviewRequest, docxReviewSnapshot } from '@/shared/api';
import type { DocxEditAnnotation, DocxReview } from '@/shared/types';
import { Dialog, DialogContent, DialogTitle } from '@/shared/ui/Dialog';

/** Utilisé par la visionneuse Word pour les versions et propositions Mike. */
export function DocxReviewPanel({ projectId, path, beforeChange, onChanged, onView, refreshKey, onReviewChange, editOriginal = false, readOnly = false }: {
  projectId: string; path: string; beforeChange(): Promise<boolean>; onChanged(): Promise<void>; onView(edit: DocxEditAnnotation): void;
  refreshKey: string; editOriginal?: boolean; onReviewChange?: (review: DocxReview) => void; readOnly?: boolean;
}) {
  // Le registre contient les versions et décisions persistées côté serveur.
  const [review, setReview] = useState<DocxReview | null>(null);
  // Une décision empêche les clics concurrents depuis les cartes.
  const [busy, setBusy] = useState<string | null>(null);
  // Les erreurs restent visibles sans fermer le document.
  const [error, setError] = useState('');
  // Une ancienne version s’ouvre en lecture seule sans changer la version active.
  const [snapshot, setSnapshot] = useState<ArrayBuffer | null>(null);
  const publish = useCallback((value: DocxReview) => { setReview(value); onReviewChange?.(value); }, [onReviewChange]);
  const refresh = useCallback(async () => publish(await docxReviewRequest(projectId, path)), [projectId, path, publish]);
  useEffect(() => {
    let live = true;
    void docxReviewRequest(projectId, path).then((value) => {
      if (live) { publish(value); setError(''); }
    }).catch(() => { if (live) setError('Historique Word indisponible.'); });
    return () => { live = false; };
  }, [projectId, path, publish, refreshKey]);
  const resolve = async (edit: DocxEditAnnotation, action: 'accept' | 'reject') => {
    if (readOnly || busy) return;
    setBusy(edit.edit_id); setError('');
    try {
      if (!await beforeChange()) return;
      if (!review) return;
      publish(await docxReviewRequest(projectId, path, { action, edit_id: edit.edit_id, expected_sha256: review.sha256, ...(editOriginal && { editOriginal }) }));
      await onChanged();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Décision impossible.'); }
    finally { setBusy(null); }
  };
  if (!review || (!review.versions.length && !review.annotations.length)) return error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null;
  const pending = review.annotations.filter((edit) => edit.status === 'pending');
  return <aside className="space-y-3" aria-label="Historique des versions Word">
    {review.versions.length > 0 && <label className="block text-sm">Versions<select aria-label="Versions Word" className="my-2 w-full rounded-md bg-muted p-2 text-sm" value={review.current_version_id ?? ''} onChange={(event) => {
      const id = event.target.value;
      if (id === review.current_version_id) return;
      void docxReviewSnapshot(projectId, path, id).then(setSnapshot).catch(() => setError('Version indisponible.'));
    }}>{review.versions.map((version) => <option key={version.id} value={version.id}>Version {version.version_number}{version.id === review.current_version_id ? ' · active' : ''}</option>)}</select></label>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="space-y-3">{pending.map((edit, index) => {
      const version = review.versions.find((candidate) => candidate.id === edit.version_id);
      return <article key={edit.edit_id} className="rounded-lg border border-border p-2.5 text-sm">
        {version && <p className="mb-1 text-xs text-muted-foreground">Version {version.version_number} · {formatDate(version.created_at)}</p>}
        <EditCardUI originalText={edit.deleted_text} replacementText={edit.inserted_text}
          reason={edit.reason} changeNumber={index + 1} status={edit.status} actionsDisabled={readOnly || busy !== null} ariaBusy={busy === edit.edit_id}
          onView={() => onView(edit)} onAccept={() => void resolve(edit, 'accept')} onReject={() => void resolve(edit, 'reject')} />
      </article>;
    })}</div>
    <Dialog open={snapshot !== null} onOpenChange={(open) => { if (!open) { setSnapshot(null); void refresh().catch(() => setError('Versions indisponibles.')); } }}><DialogContent aria-label="Ancienne version Word" wrapperClassName="z-[10000]" className="flex h-[90vh] max-w-[95vw] flex-col">
      <DialogTitle>Ancienne version Word</DialogTitle>
      {snapshot && <DocxEditor documentBuffer={snapshot} mode="viewing" showFileOpen={false} i18n={fr} style={{ flex: 1, minHeight: 0 }} />}
    </DialogContent></Dialog>
  </aside>;
}

export function DocxReviewHistory({ annotations, versions }: { annotations: DocxEditAnnotation[]; versions: DocxReview['versions'] }) {
  const completed = annotations.filter((annotation) => annotation.status !== 'pending');
  if (completed.length === 0) return null;
  return <div aria-label="Décisions Mike" className="space-y-2">
    {completed.map((annotation) => {
      const version = versions.find((candidate) => candidate.id === annotation.version_id);
      const status = annotation.status === 'accepted' ? 'Acceptée' : 'Refusée';
      return <article key={annotation.edit_id} className="rounded-lg border border-border p-2.5 text-sm">
        {version && <p className="mb-1 text-xs text-muted-foreground">Version {version.version_number} · {formatDate(version.created_at)}</p>}
        <EditCardUI originalText={annotation.deleted_text} replacementText={annotation.inserted_text} reason={annotation.reason} status={annotation.status} statusMessage={status} />
      </article>;
    })}
  </div>;
}
