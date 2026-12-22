import { useEffect, useState } from 'react';
import { PptxEditor, useDocumentSearch, useEditorState, useOpenFailure, usePptxEditor } from '@pptx-editor.dev/react';
import '@pptx-editor.dev/core/styles/editor.css';

import { useCitationPassage } from '@/piecemaker/citations/citationPassage';

function SlideStatus({ path, onFailure }: { path: string; onFailure: () => void }) {
  const status = useEditorState((snapshot) => snapshot.status);
  const { failure } = useOpenFailure();
  const passage = useCitationPassage(path);
  const editor = usePptxEditor();
  const { find, clear } = useDocumentSearch();

  useEffect(() => {
    if (failure || status === 'error') onFailure();
  }, [failure, status, onFailure]);

  useEffect(() => {
    if (status !== 'ready') return;
    if (passage?.quote && find(passage.quote, { selectFirst: true }).length) return;
    clear();
    editor?.setSelection({ kind: 'none' });
  }, [status, passage, find, clear, editor]);

  return null;
}

export default function Slides({ bytes, path, onFailure }: { bytes: Uint8Array; path: string; onFailure: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <PptxEditor
      document={bytes}
      mode="view"
      toolbar={false}
      contextMenu={false}
      openFailure={false}
      className="h-full min-h-0"
      locale={{ notes: { placeholder: 'Aucune note' } }}
      slideRail={{
        open,
        onOpenChange: setOpen,
        preset: false,
        children: <><PptxEditor.SlideRail.Collapse /><PptxEditor.SlideRail.Expand /></>,
      }}
    >
      <SlideStatus path={path} onFailure={onFailure} />
    </PptxEditor>
  );
}
