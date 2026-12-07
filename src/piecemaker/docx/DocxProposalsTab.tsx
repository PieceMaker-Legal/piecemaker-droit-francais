import type { RefObject } from 'react';
import type { DocxEditorRef } from '@eigenpal/docx-editor-react';
import type { TrackedChangeEntry } from '@eigenpal/docx-editor-core/utils/comments';

import { CommentAuthor } from '@/piecemaker/docx/CommentAuthorLogo';

type DocxProposalsTabProps = {
  trackedChanges: TrackedChangeEntry[];
  editorRef: RefObject<DocxEditorRef>;
  onResolve: (entry: TrackedChangeEntry, action: 'accept' | 'reject') => void;
};

function trackedChangeLabel(entry: TrackedChangeEntry) {
  if (entry.type === 'insertion') return `Ajouté « ${entry.text} »`;
  if (entry.type === 'deletion') return `Supprimé « ${entry.text} »`;
  if (entry.type === 'replacement') return `Remplacé « ${entry.deletedText ?? ''} » par « ${entry.text} »`;
  return `Mise en forme modifiée « ${entry.text.slice(0, 80)} »`;
}

export function DocxProposalsTab({ trackedChanges, editorRef, onResolve }: DocxProposalsTabProps) {
  const showChange = (entry: TrackedChangeEntry) => {
    const editor = editorRef.current?.getEditorRef();
    if (!editor) return;
    if (Number.isFinite(entry.revisionId) && editor.scrollToChangeId(Number(entry.revisionId))) return;
    editor.highlightRange(entry.from, entry.to);
  };
  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
      {trackedChanges.length === 0 && <p className="text-center text-sm text-muted-foreground">Aucune modification suivie dans ce document.</p>}
      {trackedChanges.map((entry) => (
        <article key={`${entry.revisionId}:${entry.from}`} aria-label="Modification suivie" className="rounded-lg border border-border p-2.5 text-sm">
          <button type="button" onClick={() => showChange(entry)} className="block w-full text-left" title="Voir dans le document">
            <CommentAuthor author={entry.author || 'Inconnu'} />
            <p className="line-clamp-3">{trackedChangeLabel(entry)}</p>
          </button>
          <div className="mt-1.5 flex gap-3 text-xs text-muted-foreground">
            <button type="button" onClick={() => onResolve(entry, 'accept')} className="hover:text-foreground">Valider</button>
            <button type="button" onClick={() => onResolve(entry, 'reject')} className="hover:text-foreground">Refuser</button>
          </div>
        </article>
      ))}
    </div>
  );
}
