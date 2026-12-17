import { useContext, useEffect, useLayoutEffect, useRef } from 'react';
import type { ComponentProps } from 'react';
import { createPortal } from 'react-dom';

import { EditorSidebar } from '@/modules/code-editor';
import { WorkspaceViewerContext } from '@/modules/piecemaker-workspace-tabs/context/WorkspaceViewerContext';
import { IdeContext } from '@/piecemaker/editor-tabs/IdeContext';
import TabbedCodeEditor from '@/piecemaker/editor-tabs/TabbedCodeEditor';
import { Card } from '@/shared/ui';

export function WorkspaceViewer(props: ComponentProps<typeof EditorSidebar>) {
  const viewer = useContext(WorkspaceViewerContext);
  const register = viewer?.register;
  const open = Boolean(props.editingFile);
  const previousFile = useRef(props.editingFile);
  const showDocument = viewer?.showDocument;
  useLayoutEffect(() => {
    if (props.editingFile && props.editingFile !== previousFile.current) showDocument?.();
    previousFile.current = props.editingFile;
  }, [props.editingFile, showDocument]);
  const registerRef = useRef(register);
  registerRef.current = register;
  useEffect(() => {
    register?.(open);
  }, [register, open]);
  useEffect(() => () => registerRef.current?.(false), []);
  const closeRef = viewer?.closeRef;
  const onCloseEditor = props.onCloseEditor;
  useEffect(() => {
    if (!closeRef || !open) return undefined;
    closeRef.current = onCloseEditor;
    return () => {
      if (closeRef.current === onCloseEditor) closeRef.current = null;
    };
  }, [closeRef, open, onCloseEditor]);

  if (!viewer) return <EditorSidebar {...props} />;
  if (!props.editingFile || !viewer.target) return null;
  const editor = <IdeContext.Provider value={viewer.ide ?? null}><TabbedCodeEditor
    file={props.editingFile}
    projectPath={props.projectPath}
    onClose={props.onCloseEditor}
    onUnsavedChangesChange={props.onUnsavedChangesChange}
    isSidebar
    isExpanded={viewer.expanded}
    onToggleExpand={viewer.ide ? null : viewer.toggleExpand}
    tabsTarget={viewer.tabsTarget}
  /></IdeContext.Provider>;
  return createPortal(viewer.tabsTarget ? editor : <Card className="piecemaker-workspace-panel" style={{ flexGrow: 1 }}>{editor}</Card>, viewer.target);
}
