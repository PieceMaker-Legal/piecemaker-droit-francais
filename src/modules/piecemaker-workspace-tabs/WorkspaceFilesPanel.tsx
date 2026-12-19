import { EllipsisVertical, EyeOff, Folder, LayoutGrid, List, Maximize2, Minimize2, Search, Users, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

import { FileTree } from '@/modules/file-tree';
import { FileArtifactMenu } from '@/modules/piecemaker-workspace-tabs/FileArtifactMenu';
import { OPEN_PANEL_EVENT } from '@/modules/piecemaker-workspace-tabs/requestWorkspacePanel';
import { OPEN_IN_EDITOR_EVENT, openInEditor } from '@/piecemaker/editor-tabs/editorPanels';
import type { Project } from '@/shared/types';
import { Card, Tooltip } from '@/shared/ui';

export type WorkspaceFilesSlots = { viewer: HTMLElement; tabs: HTMLElement; documentVisible: boolean; showDocument: () => void };

const HIDE_DOT_FOLDERS_LABEL = 'Masquer les dossiers commençant par un point';

type WorkspaceFilesPanelProps = {
  children?: ReactNode;
  dossier?: ReactNode;
  label: string;
  selectedProject: Project | null;
  documentOpen: boolean;
  expanded: boolean;
  hidden: boolean;
  style: CSSProperties;
  onSlots: (slots: WorkspaceFilesSlots | null) => void;
  onToggleExpand: () => void;
  onClose: () => void;
};

export function WorkspaceFilesPanel({ children, dossier, label, selectedProject, documentOpen, expanded, hidden, style, onSlots, onToggleExpand, onClose }: WorkspaceFilesPanelProps) {
  const [treeVisible, setTreeVisible] = useState(true);
  const [toolsVisible, setToolsVisible] = useState(false);
  const [hideDotFolders, setHideDotFolders] = useState(true);
  const [viewer, setViewer] = useState<HTMLElement | null>(null);
  const [tabs, setTabs] = useState<HTMLElement | null>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const ide = Boolean(children);
  const [view, setView] = useState<'gallery' | 'document'>('gallery');
  const [parties, setParties] = useState<boolean | null>(null);
  const showDocument = useCallback(() => setView('document'), []);
  const documentVisible = documentOpen && (!ide || view === 'document');
  const showParties = ide && Boolean(dossier) && parties === true;
  const showGallery = ide && !documentVisible;
  const hasContent = documentOpen || ide;
  const showTree = treeVisible || !hasContent;

  useEffect(() => {
    const selectPanel = (event: Event) => {
      const tab = (event as CustomEvent).detail?.tab;
      if (tab !== 'ide') return;
      setTreeVisible(true);
      setParties((current) => current === null ? null : false);
      setView('gallery');
    };
    const showArtifacts = () => setView('gallery');
    tabs?.addEventListener('click', showDocument);
    window.addEventListener(OPEN_PANEL_EVENT, selectPanel);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, showDocument);
    window.addEventListener('piecemaker:artifacts-show', showArtifacts);
    return () => {
      tabs?.removeEventListener('click', showDocument);
      window.removeEventListener(OPEN_PANEL_EVENT, selectPanel);
      window.removeEventListener(OPEN_IN_EDITOR_EVENT, showDocument);
      window.removeEventListener('piecemaker:artifacts-show', showArtifacts);
    };
  }, [tabs, showDocument]);
  const treeToggleLabel = showTree ? 'Masquer l’arborescence de fichiers' : 'Afficher l’arborescence de fichiers';

  useLayoutEffect(() => {
    const tree = treeRef.current;
    if (!tree) return;
    const filterFolders = () => {
      tree.querySelectorAll('.lucide-chevron-right').forEach((arrow) => {
        const row = arrow.closest<HTMLElement>('.select-none');
        if (!row) return;
        const name = row.querySelector('.truncate')?.textContent ?? '';
        row.hidden = hideDotFolders && name.startsWith('.');
      });
    };
    filterFolders();
    if (!hideDotFolders) return;
    const observer = new MutationObserver(filterFolders);
    observer.observe(tree, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [hideDotFolders]);

  useLayoutEffect(() => {
    onSlots(viewer && tabs ? { viewer, tabs, documentVisible, showDocument } : null);
    return () => onSlots(null);
  }, [viewer, tabs, onSlots, documentVisible, showDocument]);

  useEffect(() => {
    if (hidden || !hasContent) return undefined;
    const toggleTree = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.key.toLowerCase() !== 'y') return;
      event.preventDefault();
      setTreeVisible((current) => !current);
    };
    document.addEventListener('keydown', toggleTree);
    return () => document.removeEventListener('keydown', toggleTree);
  }, [hidden, hasContent]);

  const focusFilter = () => {
    setTreeVisible(true);
    requestAnimationFrame(() => treeRef.current?.querySelector<HTMLInputElement>('input[type="text"]')?.focus());
  };

  const treeToggle = (
    <Tooltip position="bottom" content={<span className="flex items-center gap-3">{treeToggleLabel}<kbd className="opacity-60">⇧⌘Y</kbd></span>}>
      <button type="button" aria-label={treeToggleLabel} aria-keyshortcuts="Shift+Meta+Y" aria-pressed={showTree} disabled={!hasContent} onClick={() => setTreeVisible(!showTree)}><List /></button>
    </Tooltip>
  );

  const fileTools = (
    <>
      <button type="button" aria-label="Filtrer les fichiers" onClick={focusFilter}><Search /></button>
      <Tooltip position="bottom" content={HIDE_DOT_FOLDERS_LABEL}>
        <button type="button" aria-label={HIDE_DOT_FOLDERS_LABEL} aria-pressed={hideDotFolders} onClick={() => setHideDotFolders(!hideDotFolders)}><EyeOff /></button>
      </Tooltip>
      <button type="button" aria-label="Actions sur les fichiers" aria-pressed={toolsVisible} onClick={() => setToolsVisible(!toolsVisible)}><EllipsisVertical /></button>
    </>
  );

  return (
    <Card className="piecemaker-workspace-panel piecemaker-files-panel" hidden={hidden} style={style} data-ide-files={ide} data-tree-visible={showTree}>
      {ide && <header className="piecemaker-workspace-panel-header piecemaker-explorer-header">
        {treeToggle}
        {showTree && dossier && <nav aria-label="Vues du dossier" className="flex flex-1">
          <button type="button" aria-label="Dossier" title="Dossier" aria-pressed={!showParties} onClick={() => { if (parties) setParties(false); }}><Folder /></button>
          <button type="button" aria-label="Parties" title="Parties" aria-pressed={showParties} onClick={() => setParties(true)}><Users /></button>
        </nav>}
        {showTree && !dossier && <span className="truncate text-xs font-medium">Fichiers</span>}
        {showTree && !showParties && fileTools}
      </header>}
      <header className="piecemaker-workspace-panel-header">
        {!ide && treeToggle}
        {ide && <button type="button" className="piecemaker-gallery-toggle" aria-label="Artefacts du dossier" title="Artefacts du dossier" aria-pressed={showGallery} onClick={() => setView('gallery')}><LayoutGrid />Artefacts</button>}
        <div ref={setTabs} className="piecemaker-files-tabs-slot" />
        {!ide && !documentOpen && <span className="truncate text-sm font-medium">{label}</span>}
        {!ide && fileTools}
        {!ide && <button type="button" aria-label={`${expanded ? 'Réduire' : 'Agrandir'} ${label}`} onClick={onToggleExpand}>{expanded ? <Minimize2 /> : <Maximize2 />}</button>}
        {!ide && <button type="button" aria-label={`Fermer ${label}`} onClick={onClose}><X /></button>}
      </header>
      <div className="piecemaker-files-body" data-document-open={hasContent}>
        <div ref={treeRef} className="piecemaker-files-tree" data-tools-visible={toolsVisible} hidden={!showTree || showParties} onClickCapture={(event) => {
          if (!(event.target instanceof Element) || !event.target.closest('svg') || event.target.closest('button')) return;
          const row = event.target.closest('.select-none > .contents > .group');
          if (!row || row.querySelector('.lucide-chevron-right')) return;
          event.stopPropagation();
          row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: event.clientX, clientY: event.clientY }));
        }}>
          {selectedProject && <FileArtifactMenu tree={treeRef} projectId={selectedProject.projectId} />}
          <FileTree selectedProject={selectedProject} onFileOpen={openInEditor} />
        </div>
        <div ref={setViewer} className="piecemaker-files-viewer" hidden={!documentVisible} />
        {ide && dossier && parties !== null && <div className="piecemaker-files-tree" data-ide-dossier="parties" hidden={!showTree || !showParties}>{dossier}</div>}
        {ide && <div className="piecemaker-files-viewer" hidden={!showGallery}>{children}</div>}
      </div>
    </Card>
  );
}
