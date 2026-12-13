import type { RefObject } from 'react';
import type { DocxEditorRef } from '@eigenpal/docx-editor-react';
import { Selection } from 'prosemirror-state';
import { formatDate } from '@eigenpal/docx-editor-core/utils/comments';

import { CommentAuthor } from '@/piecemaker/docx/CommentAuthorLogo';
import { BODY_PART, type TrackedChangeCard } from '@/piecemaker/docx/trackedChanges';

type DocxProposalsTabProps = {
  trackedChanges: TrackedChangeCard[];
  readOnly?: boolean;
  editorRef: RefObject<DocxEditorRef>;
  onResolve: (entry: TrackedChangeCard, action: 'accept' | 'reject') => void;
};

function trackedChangeLabel(entry: TrackedChangeCard) {
  if (entry.type === 'insertion') return `Ajouté « ${entry.text} »`;
  if (entry.type === 'deletion') return `Supprimé « ${entry.text} »`;
  if (entry.type === 'replacement') return `Remplacé « ${entry.deletedText ?? ''} » par « ${entry.text} »`;
  return `Mise en forme modifiée « ${entry.text.slice(0, 80)} »`;
}

export function DocxProposalsTab({ trackedChanges, editorRef, onResolve, readOnly = false }: DocxProposalsTabProps) {
  const showChange = (entry: TrackedChangeCard) => {
    const editor = editorRef.current?.getEditorRef();
    if (!editor) return;
    if (entry.part !== BODY_PART) {
      const view = editor.getHfPmViews?.().get(entry.part);
      if (!view) return;
      view.dispatch(view.state.tr.setSelection(Selection.near(view.state.doc.resolve(entry.from))).scrollIntoView());
      view.focus();
      return;
    }
    if (Number.isFinite(entry.revisionId) && editor.scrollToChangeId(entry.revisionId)) return;
    editor.highlightRange(entry.from, entry.to);
  };
  return (
    <div aria-label="Modifications suivies" className="space-y-2">
      {trackedChanges.length === 0 && <p className="text-center text-sm text-muted-foreground">Aucune modification suivie dans ce document.</p>}
      {trackedChanges.map((entry) => (
        <article key={`${entry.part}:${entry.revisionId}:${entry.from}`} aria-label="Modification suivie" className="rounded-lg border border-border p-2.5 text-sm">
          <button type="button" onClick={() => showChange(entry)} className="block w-full text-left" title="Voir la modification dans le document">
            <CommentAuthor author={entry.author || 'Inconnu'} />
            {entry.date && <p className="text-xs text-muted-foreground">{formatDate(entry.date)}</p>}
            <p className="line-clamp-3">{trackedChangeLabel(entry)}</p>
          </button>
          <div className="mt-1.5 flex gap-3 text-xs text-muted-foreground">
            <button type="button" disabled={readOnly} onClick={() => onResolve(entry, 'accept')} className="hover:text-foreground">Valider</button>
            <button type="button" disabled={readOnly} onClick={() => onResolve(entry, 'reject')} className="hover:text-foreground">Refuser</button>
          </div>
        </article>
      ))}
    </div>
  );
}
