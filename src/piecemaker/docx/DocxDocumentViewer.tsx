import { lazy, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { DocxEditor, type DocxEditorRef } from '@eigenpal/docx-editor-react';
import { parseDocx, type Document as DocxModel } from '@eigenpal/docx-editor-core';
import { toProseDoc } from '@eigenpal/docx-editor-core/prosemirror/conversion';
import { acceptChangeById, rejectChangeById } from '@eigenpal/docx-editor-core/prosemirror/commands';
import type { RenderedDomContext } from '@eigenpal/docx-editor-core/plugin-api';
import { createComment } from '@eigenpal/docx-editor-core/prosemirror/commentOps';
import { createCommentIdAllocator, PENDING_COMMENT_ID, seedCommentAllocator } from '@eigenpal/docx-editor-core/prosemirror/commentIdAllocator';
import type { Comment } from '@eigenpal/docx-editor-core/types/content';
import { PanelRight } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { EditorView } from 'prosemirror-view';
import '@eigenpal/docx-editor-react/styles.css';
import fr from '@eigenpal/docx-editor-i18n/fr';
import './docxDocumentViewer.css';

import { DocxReviewHistory, DocxReviewPanel } from '@/modules/docx-review';
import { useAuth } from '@/modules/auth';
import type { DocxReview, DocxCommentChoice, DocxCommentChoiceCommand } from '@piecemaker/docx-review';
import { chooseCommentText, commentChoices } from '@/piecemaker/docx/commentChoices';
import { useCommentQuestions } from '@/piecemaker/docx/useCommentQuestions';
import { useCitationPassage } from '@/piecemaker/citations/citationPassage';
import { citationRangeInDoc, clearDocxCitationHighlight, highlightCitationInDocx } from '@/piecemaker/citations/docxPassage';
import { api, authenticatedFetch, docxReviewRequest, identityTerms } from '@/shared/api';
import { DocxSaveContext } from '@/piecemaker/docx/pendingSaves';
import { useTheme } from '@/shared/context/ThemeContext';
import { IdentityTab } from '@/piecemaker/editor-tabs/IdentityTab';
import { footnotePassages, highlightIdentities, highlightRanges, renderedSourceRanges } from '@/piecemaker/docx/identityHighlights';
import { documentTargetFromEvent, sourceRanges, type SourceEntry, type SourceRange, type DocumentTarget } from '@/piecemaker/docx/documentTarget';
import { BODY_PART, trackedChangeCards, type TrackedChangeCard } from '@/piecemaker/docx/trackedChanges';
import { DocxSourcesPanel } from '@/piecemaker/docx/DocxSourcesPanel';
import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import { IdeContext } from '@/piecemaker/editor-tabs/IdeContext';
import { DocxSidePanel, type DocxPanelTab } from '@/piecemaker/docx/DocxSidePanel';
import { DocxChatTab } from '@/piecemaker/docx/DocxChatTab';
import { DocxCommentsTab } from '@/piecemaker/docx/DocxCommentsTab';
import { DocxParties } from '@/piecemaker/docx/DocxParties';
import { DocxProposalsTab } from '@/piecemaker/docx/DocxProposalsTab';
import { DocxWorkflowsTab } from '@/piecemaker/docx/DocxWorkflowsTab';
import { useOptionalProjectMainState } from '@/piecemaker/projectState';
import { useSelectedProvider } from '@/shared/selectedProvider';
import type { CodeEditorFile } from '@/shared/types';

// Imported lazily: the artifacts panel itself opens .docx artifacts with this viewer.
const ProjectCustomView = lazy(() => import('@/modules/piecemaker-artifacts/ArtifactsPanel').then((module) => ({ default: module.ProjectCustomView })));

const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const VERSION_POLL_MS = 1000;
const MISSING_FILE_MS = 10_000;
const SAVE_DEBOUNCE_MS = 800;
const MIN_FIT_ZOOM = 0.6;
const SAVE_RETRY_MS = 3000;
const networkFailure = (error: unknown) => error instanceof TypeError && /Load failed|Failed to fetch|NetworkError/.test(error.message);
const shownError = (error: unknown) => networkFailure(error) ? null : String(error);
const MAX_FIT_ZOOM = 1;
const REVISION_MARK_SELECTOR = '.docx-insertion, .docx-deletion, [data-revision-id]';
const NARROW_VIEWER_WIDTH = 800;
const COMMENT_MARK_SELECTOR = '[data-comment-id]';
const ADD_COMMENT_BUTTON_SELECTOR = 'button[style*="translate(-50%, -50%)"]';
const FOOTNOTE_AREA_SELECTOR = '.layout-footnote-area';
const SELECTION_RECT_SELECTOR = '[data-testid="selection-overlay"] > div';
const ADD_COMMENT_BUTTON_GAP_PX = 18;
const ADD_COMMENT_BUTTON_HALF_PX = 14;

function isSelectorTarget(target: EventTarget | null, selector: string) {
  return target instanceof Element && Boolean(target.closest(selector));
}

type PagedEditorHandle = NonNullable<ReturnType<DocxEditorRef['getEditorRef']>>;
type IdentityTarget = Extract<DocumentTarget, { kind: 'identity' }>;
type NoteTarget = Extract<DocumentTarget, { kind: 'note' }> & { documentPath: string };
type ViewerTarget = IdentityTarget | NoteTarget | { kind: 'add'; text: string };
type IdentityLookupState = { projectId?: string; filePath: string; target: ViewerTarget | null };

function pagedEditorParts(editor: PagedEditorHandle | null): [string, EditorView][] {
  if (!editor) return [];
  const parts: [string, EditorView][] = [];
  const body = editor.getView();
  if (body) parts.push([BODY_PART, body]);
  const headersAndFooters = editor.getHfPmViews?.();
  if (!headersAndFooters) return parts;
  for (const [rId, view] of headersAndFooters) {
    if (view) parts.push([rId, view]);
  }
  return parts;
}

function pagedEditorViews(editor: PagedEditorHandle | null): EditorView[] {
  return pagedEditorParts(editor).map(([, view]) => view);
}

function applyTrackedChangeCommand(view: EditorView, action: 'accept' | 'reject', ids: number[]) {
  let applied = false;
  for (const id of ids) {
    const command = action === 'accept' ? acceptChangeById(id) : rejectChangeById(id);
    if (command(view.state, view.dispatch)) applied = true;
  }
  return applied;
}

type DocxDocumentViewerProps = {
  file: CodeEditorFile;
  projectId?: string;
  isSidebar: boolean;
  onClose: () => void;
};

function fitPageWidth(container: HTMLElement, editor: DocxEditorRef | null, lastLayout: { current: string }) {
  const scroller = container.querySelector<HTMLElement>('.docx-editor__scroll-container');
  const page = container.querySelector<HTMLElement>('.layout-page');
  if (!editor || !scroller || !page) return;
  const availableWidth = scroller.clientWidth;
  const layout = `${availableWidth}:${page.offsetWidth}`;
  if (availableWidth <= 0 || page.offsetWidth <= 0 || layout === lastLayout.current) return;
  lastLayout.current = layout;
  const previousZoom = editor.getZoom();
  const nextZoom = Math.min(MAX_FIT_ZOOM, Math.max(MIN_FIT_ZOOM, availableWidth / page.offsetWidth));
  const previousScrollTop = scroller.scrollTop;
  editor.setZoom(nextZoom);
  requestAnimationFrame(() => {
    if (scroller.scrollTop === previousScrollTop) scroller.scrollTop = previousScrollTop * nextZoom / previousZoom;
  });
}

function placeAddCommentButtonAboveSelection(container: HTMLElement) {
  const button = container.querySelector<HTMLElement>(ADD_COMMENT_BUTTON_SELECTOR);
  const origin = button?.offsetParent;
  if (!button || !origin) return;
  const first = [...container.querySelectorAll(SELECTION_RECT_SELECTOR)]
    .map((element) => element.getBoundingClientRect())
    .filter((rect) => rect.width > 2)
    .sort((a, b) => a.top - b.top || a.left - b.left)[0];
  if (!first) return;
  const originRect = origin.getBoundingClientRect();
  const top = `${Math.round(first.top - originRect.top - ADD_COMMENT_BUTTON_GAP_PX)}px`;
  const left = `${Math.round(first.left - originRect.left + ADD_COMMENT_BUTTON_HALF_PX)}px`;
  if (button.style.top !== top) button.style.top = top;
  if (button.style.left !== left) button.style.left = left;
}

function applyDocumentDiff(view: EditorView, model: DocxModel) {
  const next = view.state.schema.nodeFromJSON(toProseDoc(model, { styles: model.package?.styles }).toJSON());
  const current = view.state.doc;
  const start = current.content.findDiffStart(next.content);
  const end = current.content.findDiffEnd(next.content);
  if (start == null || !end) return;
  const overlap = start - Math.min(end.a, end.b);
  const endA = overlap > 0 ? end.a + overlap : end.a;
  const endB = overlap > 0 ? end.b + overlap : end.b;
  view.dispatch(view.state.tr.replace(start, endA, next.slice(start, endB)).setMeta('addToHistory', false));
}

function nextFrames(count: number) {
  return new Promise<void>((resolve) => {
    const step = (remaining: number) => (remaining === 0 ? resolve() : requestAnimationFrame(() => step(remaining - 1)));
    step(count);
  });
}

function countThreads(comments: { parentId?: number | null; done?: boolean }[]) {
  return comments.filter((comment) => comment.parentId == null && !comment.done).length;
}

function markPendingComment(view: EditorView, commentId: number | null) {
  const type = view.state.schema.marks.comment;
  if (!type) return false;
  const tr = view.state.tr;
  let found = false;
  view.state.doc.descendants((node, position) => {
    const pending = node.marks.find((mark) => mark.type === type && mark.attrs.commentId === PENDING_COMMENT_ID);
    if (!node.isText || !pending) return;
    found = true;
    tr.removeMark(position, position + node.nodeSize, pending);
    if (commentId !== null) tr.addMark(position, position + node.nodeSize, type.create({ commentId }));
  });
  if (found) view.dispatch(tr);
  return found;
}

function markCommentRange(view: EditorView, range: { from: number; to: number; text: string }, commentId: number) {
  const type = view.state.schema.marks.comment;
  const { from, to } = range;
  if (!type || to > view.state.doc.content.size || view.state.doc.textBetween(from, to, '\n').trim() !== range.text) return false;
  view.dispatch(view.state.tr.addMark(from, to, type.create({ commentId })));
  return true;
}

function footnoteSelection(container: HTMLElement) {
  const selection = window.getSelection();
  const quote = selection?.toString().trim();
  const anchor = selection?.anchorNode;
  const content = (anchor instanceof Element ? anchor : anchor?.parentElement)?.closest('.layout-footnote-content');
  if (!selection || !quote || !content || !container.contains(content)) return null;
  const number = Number(content.textContent?.match(/^\s*(\d+)/)?.[1]);
  return Number.isInteger(number) ? { quote, number, rect: selection.getRangeAt(0).getBoundingClientRect() } : null;
}

type CaretSpot = { node: Node; offset: number };

function caretAt(point: { x: number; y: number }): CaretSpot | null {
  const position = document.caretPositionFromPoint?.(point.x, point.y);
  if (position) return { node: position.offsetNode, offset: position.offset };
  const range = document.caretRangeFromPoint?.(point.x, point.y);
  return range ? { node: range.startContainer, offset: range.startOffset } : null;
}

function footnoteOf(spot: CaretSpot) {
  return (spot.node instanceof Element ? spot.node : spot.node.parentElement)?.closest('.layout-footnote-content') ?? null;
}

function selectFootnoteText(start: { x: number; y: number }, end: { x: number; y: number }) {
  if (window.getSelection()?.toString()) return;
  const from = caretAt(start);
  const to = caretAt(end);
  if (!from || !to) return;
  const note = footnoteOf(from);
  if (!note || note !== footnoteOf(to)) return;
  window.getSelection()?.setBaseAndExtent(from.node, from.offset, to.node, to.offset);
}

function footnoteRefRange(view: EditorView, number: number) {
  const ids: unknown[] = [];
  let range = null as { from: number; to: number } | null;
  view.state.doc.descendants((node, position) => {
    const mark = node.marks.find((candidate) => candidate.type.name === 'footnoteRef' && candidate.attrs.noteType !== 'endnote');
    if (range || !node.isText || !mark) return;
    if (!ids.includes(mark.attrs.id)) ids.push(mark.attrs.id);
    if (ids.length === number) range = { from: position, to: position + node.nodeSize };
  });
  return range;
}

const PASSAGE_TITLE_LENGTH = 60;

function decodeDocumentPath(filePath: string): string {
  try {
    return decodeURIComponent(filePath);
  } catch {
    return filePath;
  }
}

export default function DocxDocumentViewer({ file, projectId, isSidebar, onClose }: DocxDocumentViewerProps) {
  const { isDarkMode } = useTheme();
  const { user } = useAuth();
  const registerSave = useContext(DocxSaveContext);
  const editorRef = useRef<DocxEditorRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const renderedDomContextRef = useRef<RenderedDomContext | null>(null);
  const lastLayoutRef = useRef('');
  const versionRef = useRef<number | null>(null);
  const userEditingRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const savePromiseRef = useRef(Promise.resolve(true));
  const editVersionRef = useRef(0);
  const savedEditVersionRef = useRef(0);
  const documentEpochRef = useRef(0);
  const loadingEpochRef = useRef<number | null>(null);
  const resolvedPathRef = useRef(file.path);
  const shownPathRef = useRef<string | null>(null);
  const replacingDocumentRef = useRef(false);
  const [loaded, setLoaded] = useState<{ buffer: ArrayBuffer; version: number; filePath: string; artifact: boolean; original: boolean; external: boolean } | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const readOnly = Boolean(loaded?.original && !unlocked);
  const [review, setReview] = useState<DocxReview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enAttente, setEnAttente] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [savedChoices, setSavedChoices] = useState<Record<number, DocxCommentChoice>>({});
  const [choosing, setChoosing] = useState(false);
  const [sourcesVersion, setSourcesVersion] = useState('');
  const pendingChoices = useRef<DocxCommentChoiceCommand[]>([]);
  const choices = useMemo(() => commentChoices(comments, savedChoices, editorRef.current?.getEditorRef()?.getView()?.state.doc), [comments, savedChoices]);
  const commentsRef = useRef(comments);
  commentsRef.current = comments;
  const commentIdsRef = useRef(createCommentIdAllocator());
  const [commentDraft, setCommentDraft] = useState<string | null>(null);
  const commentDraftRangeRef = useRef<{ from: number; to: number; text: string } | null>(null);
  const noteDragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [noteCommentAt, setNoteCommentAt] = useState<{ x: number; y: number } | null>(null);
  const [trackedChanges, setTrackedChanges] = useState<TrackedChangeCard[]>([]);
  const [focusedCommentId, setFocusedCommentId] = useState<number | null>(null);
  const commentCount = countThreads(comments);
  const ide = useContext(IdeContext);
  const main = useOptionalProjectMainState();
  const selectedProvider = useSelectedProvider();
  const projectPath = main?.selectedProject?.projectId === projectId ? main?.selectedProject?.fullPath : undefined;
  const [localOpen, setPanelOpen] = useState(true);
  const panelOpen = ide ? ide.visible : localOpen;
  const [localTab, setLocalTab] = useState<DocxPanelTab>('chat');
  const [ideTab, setIdeTab] = useState<DocxPanelTab>('chat');
  const [parallelTab, setParallelTab] = useState<DocxPanelTab>('chat');
  const panelTab = ide ? ideTab : localTab;
  const parallelFocused = Boolean(ide?.parallel && (ide.parallelFocused || !ide.target));
  useLayoutEffect(() => setIdeTab('chat'), [ide?.visible, ide?.target, ide?.generation]);
  useLayoutEffect(() => setParallelTab('chat'), [ide?.visible, ide?.parallel?.target, ide?.parallel?.generation]);
  const [demandeChat, setDemandeChat] = useState<string | null>(null);
  const [workflow, setWorkflow] = useState<{ prompt: string; sessionId: string | null; instance?: string } | null>(null);
  const workflowChat = workflow?.instance ? ide?.parallel : ide;
  useEffect(() => {
    if (!workflow) return;
    if (!projectId || !ide?.visible || !workflowChat?.target || workflowChat.sessionId !== workflow.sessionId || workflowChat.instance !== workflow.instance) {
      setWorkflow(null);
      return;
    }
    const timer = window.setInterval(() => {
      if (!askOpenChat(projectId, workflow.sessionId, workflow.prompt, workflow.instance)) return;
      window.clearInterval(timer);
      setWorkflow(null);
    }, 300);
    return () => window.clearInterval(timer);
  }, [workflow, projectId, ide?.visible, workflowChat?.target, workflowChat?.sessionId, workflowChat?.instance]);
  const outlineShown = panelOpen && (panelTab === 'outline' || parallelTab === 'outline');
  const outlineHostRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = outlineHostRef.current;
    const root = containerRef.current;
    if (!outlineShown || !host || !root) return;
    const place = () => {
      const box = host.getBoundingClientRect();
      root.style.setProperty('--docx-outline-top', `${box.top}px`);
      root.style.setProperty('--docx-outline-left', `${box.left}px`);
      root.style.setProperty('--docx-outline-width', `${box.width}px`);
      root.style.setProperty('--docx-outline-height', `${box.height}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(host);
    window.addEventListener('resize', place);
    return () => { observer.disconnect(); window.removeEventListener('resize', place); };
  }, [outlineShown, parallelTab]);
  const [selectionMenu, setSelectionMenu] = useState<{ text: string; left: number; top: number } | null>(null);
  const lastPickedRef = useRef('');
  const passage = useCitationPassage(file.path);
  const commentsOpenFromClickRef = useRef(false);
  const [identityLookup, setIdentityLookup] = useState<IdentityLookupState>(() => ({ projectId, filePath: file.path, target: null }));
  if (identityLookup.projectId !== projectId || identityLookup.filePath !== file.path) setIdentityLookup({ projectId, filePath: file.path, target: null });
  const currentIdentityTarget = identityLookup.projectId === projectId && identityLookup.filePath === file.path ? identityLookup.target : null;
  const [sourceEntries, setSourceEntries] = useState<SourceEntry[]>([]);
  const passages = useRef<SourceRange[]>([]);
  useEffect(() => { setSourceEntries([]); }, [loaded?.filePath, projectId, sourcesVersion]);
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !sourceEntries.length) return;
    const stop = highlightRanges(root, 'piecemaker-docx-source', () => {
      const view = editorRef.current?.getEditorRef()?.getView();
      if (!view) return [];
      passages.current = sourceRanges(view.state.doc, sourceEntries);
      return renderedSourceRanges(root, passages.current);
    });
    return () => { stop(); passages.current = []; };
  }, [sourceEntries]);
  const [caseIdentityTerms, setCaseIdentityTerms] = useState<{ projectId?: string; terms: string[] }>({ terms: [] });
  useEffect(() => {
    if (!projectId) return;
    let active = true;
    identityTerms(projectId).then((terms) => { if (active) setCaseIdentityTerms({ projectId, terms }); }, () => undefined);
    return () => { active = false; };
  }, [projectId, file.path]);
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !loaded || caseIdentityTerms.projectId !== projectId) return undefined;
    return highlightIdentities(root, caseIdentityTerms.terms);
  }, [loaded, caseIdentityTerms, projectId]);

  const fetchVersion = useCallback(async (includeArtifact = false) => {
    const epoch = documentEpochRef.current;
    const requestVersion = (filePath: string) => {
      const query = new URLSearchParams({ projectId: projectId ?? '', path: filePath });
      query.set('includeSources', 'true');
      if (includeArtifact) {
        query.set('includeArtifact', 'true');
        query.set('includeChoices', 'true');
      }
      return authenticatedFetch(`/api/piecemaker/docx-document/version?${query}`);
    };
    let filePath = resolvedPathRef.current;
    let response = await requestVersion(filePath);
    if (response.status === 400 || response.status === 404) {
      const decodedPath = decodeDocumentPath(filePath);
      if (decodedPath !== filePath) {
        filePath = decodedPath;
        response = await requestVersion(filePath);
      }
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (epoch === documentEpochRef.current) resolvedPathRef.current = filePath;
    const current = (await response.json()) as { version: number; artifact?: boolean; original?: boolean; external?: boolean; choices?: Record<number, DocxCommentChoice>; sourcesVersion?: number };
    if (epoch === documentEpochRef.current) setSourcesVersion(`${current.version}:${current.sourcesVersion ?? 0}`);
    return { filePath, version: current.version, artifact: Boolean(current.artifact), original: Boolean(current.original), external: Boolean(current.external), choices: current.choices };
  }, [projectId]);

  const load = useCallback(async (discardChanges = false) => {
    if (!projectId) return;
    const epoch = documentEpochRef.current;
    if (loadingEpochRef.current === epoch) return;
    loadingEpochRef.current = epoch;
    try {
      const { filePath, version, artifact, original, external, choices: persisted } = await fetchVersion(true);
      if (epoch !== documentEpochRef.current) return;
      const response = await api.readFileBlob(projectId, filePath);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = await response.arrayBuffer();
      const editor = editorRef.current;
      const inPlace = editor !== null && shownPathRef.current === filePath;
      const parsed = inPlace ? await parseDocx(buffer).catch(() => null) : null;
      if (epoch !== documentEpochRef.current) return;
      if (!discardChanges && editVersionRef.current !== savedEditVersionRef.current) {
        setConflict(true);
        return;
      }
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      userEditingRef.current = false;
      editVersionRef.current = 0;
      savedEditVersionRef.current = 0;
      savePromiseRef.current = Promise.resolve(true);
      setConflict(false);
      versionRef.current = version;
      pendingChoices.current = [];
      setChoosing(false);
      setSavedChoices(persisted ?? {});
      setError(null);
      setEnAttente(false);
      if (editor && parsed) {
        setLoaded((current) => current && (current.artifact !== artifact || current.original !== original) ? { ...current, artifact, original } : current);
        const scroller = containerRef.current?.querySelector<HTMLElement>('.docx-editor__scroll-container');
        const scrollTop = scroller?.scrollTop ?? 0;
        replacingDocumentRef.current = true;
        editor.loadDocument(parsed);
        await nextFrames(1);
        const view = editor.getEditorRef()?.getView();
        if (view) applyDocumentDiff(view, parsed);
        await nextFrames(2);
        if (scroller) scroller.scrollTop = scrollTop;
        replacingDocumentRef.current = false;
        return;
      }
      shownPathRef.current = filePath;
      setReview(null);
      setUnlocked(false);
      setLoaded({ buffer, version, filePath, artifact, original, external });
    } finally {
      if (loadingEpochRef.current === epoch) loadingEpochRef.current = null;
    }
  }, [fetchVersion, projectId]);

  useEffect(() => {
    const epoch = ++documentEpochRef.current;
    resolvedPathRef.current = file.path;
    versionRef.current = null;
    const openedAt = Date.now();
    const missing = (error: unknown) => error instanceof Error && /HTTP 404/.test(error.message);
    load().catch((loadError: unknown) => {
      if (epoch !== documentEpochRef.current) return;
      if (missing(loadError)) return;
      setError(shownError(loadError));
    });
    const poll = window.setInterval(() => {
      if (savingRef.current) return;
      fetchVersion()
        .then(({ version }) => {
          if (epoch !== documentEpochRef.current || savingRef.current) return;
          if (version !== versionRef.current) {
            if (editVersionRef.current !== savedEditVersionRef.current) setConflict(true);
            else return load();
            return;
          }
        })
        .catch(() => {
          if (epoch !== documentEpochRef.current) return;
          if (versionRef.current !== null || Date.now() - openedAt < MISSING_FILE_MS) return;
          setError(`Fichier introuvable : ${file.path}`);
        });
    }, VERSION_POLL_MS);
    return () => {
      documentEpochRef.current += 1;
      window.clearInterval(poll);
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    };
  }, [fetchVersion, file.path, load]);

  const save = useCallback((): Promise<boolean> => {
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    const editVersion = editVersionRef.current;
    if (editVersion === savedEditVersionRef.current) return savePromiseRef.current;
    const editor = editorRef.current;
    if (!editor) return Promise.resolve(false);
    const filePath = resolvedPathRef.current;
    const epoch = documentEpochRef.current;
    savingRef.current = true;
    const commands = pendingChoices.current;
    const snapshot = editor.save();
    void snapshot.catch(() => {});
    const operation = savePromiseRef.current.then(async () => {
      if (editVersion <= savedEditVersionRef.current) return true;
      try {
        const buffer = await snapshot;
        if (!buffer) throw new Error('Le document ne peut pas être enregistré.');
        const documentQuery = new URLSearchParams({ projectId: projectId ?? '', path: filePath });
        const withChoices = commands.length > 0 && commands === pendingChoices.current;
        const headers: Record<string, string> = { 'If-Match': String(versionRef.current) };
        if (unlocked) headers['X-PieceMaker-Edit-Original'] = 'true';
        let body: FormData | ArrayBuffer = buffer;
        if (withChoices) {
          body = new FormData();
          body.append('commands', JSON.stringify(commands));
          body.append('document', new Blob([buffer], { type: DOCX_MIME_TYPE }), 'document.docx');
        } else headers['Content-Type'] = DOCX_MIME_TYPE;
        const response = await authenticatedFetch(`/api/piecemaker/docx-document?${documentQuery}`, { method: 'PUT', headers, body });
        if (response.status === 409) {
          setConflict(true);
          return false;
        }
        if (!response.ok) throw new Error((await response.json().catch(() => null))?.error || `HTTP ${response.status}`);
        const saved = (await response.json()) as { version: number; choices?: Record<number, DocxCommentChoice> };
        if (epoch === documentEpochRef.current && filePath === resolvedPathRef.current) {
          versionRef.current = saved.version;
          if (withChoices) {
            pendingChoices.current = [];
            setSavedChoices(saved.choices ?? {});
            setChoosing(false);
          }
        }
        savedEditVersionRef.current = editVersion;
        setConflict(false);
        setError(null);
        setEnAttente(false);
        return true;
      } catch (saveError) {
        if (epoch !== documentEpochRef.current) return false;
        setError(shownError(saveError));
        setEnAttente(networkFailure(saveError));
        if (networkFailure(saveError)) saveTimerRef.current = window.setTimeout(() => { void save(); }, SAVE_RETRY_MS);
        return false;
      }
    });
    savePromiseRef.current = operation;
    void operation.then(() => { if (savePromiseRef.current === operation) savingRef.current = false; });
    return operation;
  }, [projectId, unlocked]);

  const flush = useCallback(async () => {
    do {
      if (!await save()) return false;
    } while (editVersionRef.current !== savedEditVersionRef.current);
    return true;
  }, [save]);

  useEffect(() => registerSave?.(flush), [flush, registerSave]);

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!savingRef.current && editVersionRef.current === savedEditVersionRef.current) return;
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, []);
  useLayoutEffect(() => () => { void save(); }, [save]);

  const scheduleSave = useCallback(() => {
    if (readOnly || !userEditingRef.current) return;
    editVersionRef.current += 1;
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => { void save(); }, SAVE_DEBOUNCE_MS);
  }, [save, readOnly]);

  const changeComments = useCallback((next: Comment[]) => {
    commentsRef.current = next;
    setComments(next);
  }, []);

  const newComment = (text: string, author: string, parentId?: number) => {
    seedCommentAllocator(commentIdsRef.current, commentsRef.current, editorRef.current?.getEditorRef()?.getView() ?? null);
    return createComment(commentIdsRef.current, text, author, parentId);
  };

  const storeComment = (comment: Comment) => {
    changeComments([...commentsRef.current, comment]);
    userEditingRef.current = true;
    scheduleSave();
  };

  const addReply = (commentId: number, text: string, author: string) => {
    if (!commentsRef.current.some((comment) => comment.id === commentId)) return false;
    storeComment(newComment(text, author, commentId));
    return true;
  };

  const openPanel = (tab: DocxPanelTab, second = parallelFocused) => {
    const chat = second ? ide?.parallel : ide;
    chat?.web?.select(false);
    chat?.review?.close();
    if (!ide) {
      setLocalTab(tab);
      setPanelOpen(true);
      return;
    }
    if (tab === 'outline' && (second ? ideTab : parallelTab) === 'outline') (second ? setIdeTab : setParallelTab)('chat');
    (second ? setParallelTab : setIdeTab)(tab);
  };

  const commentQuestions = useCommentQuestions({
    projectId,
    chat: ide ? (parallelFocused ? ide.parallel : ide.target ? ide : null) : undefined,
    filePath: loaded?.filePath,
    documentName: loaded?.filePath.split(/[\\/]/).pop() || file.name,
    editorRef,
    addReply,
    onAnswered: () => {
      userEditingRef.current = true;
      openPanel('comments');
      scheduleSave();
    },
  });

  const close = async () => { if (await flush()) onClose(); };

  const reloadExternal = async () => {
    if (!window.confirm('Abandonner vos modifications locales et recharger le document du disque ?')) return;
    try { await savePromiseRef.current; await load(true); } catch (loadError) { setError(shownError(loadError)); }
  };

  const overwriteExternal = async () => {
    if (!window.confirm('Remplacer la version du disque par vos modifications locales ?')) return;
    try {
      versionRef.current = (await fetchVersion()).version;
      await save();
    } catch (saveError) { setError(shownError(saveError)); }
  };

  const loadedPath = loaded?.filePath;
  useEffect(() => {
    const width = containerRef.current?.clientWidth ?? 0;
    if (loadedPath && width > 0 && width < NARROW_VIEWER_WIDTH) setPanelOpen(false);
  }, [loadedPath]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !loaded) return undefined;
    lastLayoutRef.current = '';
    const fit = () => fitPageWidth(container, editorRef.current, lastLayoutRef);
    const resizeObserver = new ResizeObserver(fit);
    let frame = 0;
    const mutationObserver = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!lastLayoutRef.current) fit();
        placeAddCommentButtonAboveSelection(container);
      });
    });
    resizeObserver.observe(container);
    mutationObserver.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    fit();
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [loaded]);

  useEffect(() => {
    if (!loaded || !passage?.quote) return undefined;
    let cancelled = false;
    let timer = 0;
    const tryHighlight = () => {
      if (cancelled) return;
      const views = pagedEditorViews(editorRef.current?.getEditorRef() ?? null);
      if (views.length === 0) {
        timer = window.setTimeout(tryHighlight, 80);
        return;
      }
      highlightCitationInDocx(views, passage.quote);
    };
    timer = window.setTimeout(tryHighlight, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      clearDocxCitationHighlight();
    };
  }, [loaded, passage?.nonce, passage?.quote]);

  const refreshTrackedChanges = () => {
    setTrackedChanges(pagedEditorParts(editorRef.current?.getEditorRef() ?? null).flatMap(([part, view]) => trackedChangeCards(view.state, part)));
  };

  const resolveTrackedChanges = (entries: TrackedChangeCard[], action: 'accept' | 'reject') => {
    const editor = editorRef.current?.getEditorRef() ?? null;
    if (!editor || readOnly) return;
    let applied = false;
    for (const [part, view] of pagedEditorParts(editor)) {
      const ids = entries.filter((entry) => entry.part === part).flatMap((entry) => [entry.revisionId, ...(entry.coalescedRevisionIds ?? [])]);
      if (applyTrackedChangeCommand(view, action, [...new Set(ids)])) applied = true;
    }
    if (!applied) return;
    userEditingRef.current = true;
    editor.relayout();
    scheduleSave();
    refreshTrackedChanges();
  };

  const [acceptingAll, setAcceptingAll] = useState(false);
  const acceptAll = async (native: TrackedChangeCard[]) => {
    if (acceptingAll || readOnly || !loaded) return;
    const pending = review?.annotations.filter((edit) => edit.status === 'pending') ?? [];
    const epoch = documentEpochRef.current;
    setAcceptingAll(true);
    let changed = false;
    try {
      resolveTrackedChanges(native, 'accept');
      if (!await flush() || !pending.length || !projectId || loaded.external || epoch !== documentEpochRef.current) return;
      let current = await docxReviewRequest(projectId, loaded.filePath);
      for (const edit of pending) {
        if (epoch !== documentEpochRef.current) return;
        if (!current.annotations.some((item) => item.edit_id === edit.edit_id && item.status === 'pending')) continue;
        current = await docxReviewRequest(projectId, loaded.filePath, { action: 'accept', edit_id: edit.edit_id, expected_sha256: current.sha256, editOriginal: unlocked });
        changed = true;
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Validation interrompue.');
    } finally {
      if (changed && epoch === documentEpochRef.current) await load();
      setAcceptingAll(false);
    }
  };

  const markUserEditing = () => { userEditingRef.current = true; };

  const markCommentOpenGesture = (event: { target: EventTarget | null }) => {
    commentsOpenFromClickRef.current = isSelectorTarget(event.target, REVISION_MARK_SELECTOR);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isSelectorTarget(event.target, FOOTNOTE_AREA_SELECTOR)) event.stopPropagation();
    markUserEditing();
    markCommentOpenGesture(event);
  };

  const openSourceFromEvent = (event: MouseEvent | KeyboardEvent) => {
    if (!projectId) return;
    const editor = editorRef.current;
    const view = editor?.getEditorRef()?.getView();
    const context = renderedDomContextRef.current;
    if (!editor || !view || !context) return;
    if (event instanceof KeyboardEvent && (!(event.target instanceof Node) || !view.dom.contains(event.target))) return;
    const target = documentTargetFromEvent(event, view, view, { ...context, zoom: editor.getZoom() }, caseIdentityTerms.projectId === projectId ? caseIdentityTerms.terms : [], passages.current);
    if (target?.kind === 'identity') {
      setIdentityLookup({ projectId, filePath: file.path, target });
      openPanel('fiche');
    }
    if (target?.kind === 'note' && loaded) {
      setIdentityLookup({ projectId, filePath: file.path, target: { ...target, documentPath: loaded.filePath } });
      openPanel('sources');
    }
  };

  const openCommentFromClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) return false;
    const value = event.target.closest(COMMENT_MARK_SELECTOR)?.getAttribute('data-comment-id');
    if (!value?.trim()) return false;
    const id = Number(value);
    if (!Number.isFinite(id) || id === PENDING_COMMENT_ID) return false;
    setFocusedCommentId(id);
    openPanel('comments');
    return true;
  };

  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (isSelectorTarget(event.target, 'a, button, [data-docx-side-panel]')) return;
    if (openCommentFromClick(event)) return;
    if (isSelectorTarget(event.target, REVISION_MARK_SELECTOR)) {
      openPanel('comments');
      return;
    }
    openSourceFromEvent(event.nativeEvent);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    markUserEditing();
    if (event.key === 'Enter' || event.key === ' ') openSourceFromEvent(event.nativeEvent);
  };

  const backToParties = () => {
    setIdentityLookup({ projectId, filePath: file.path, target: null });
    editorRef.current?.getEditorRef()?.getView()?.focus();
  };

  const closeSidePanel = () => {
    backToParties();
    if (ide) openPanel('chat');
    else setPanelOpen(false);
  };

  const pickSelection = (event: { target: EventTarget | null; clientX?: number; clientY?: number }) => {
    if (!loaded || isSelectorTarget(event.target, '[data-docx-side-panel], button, input, textarea, select')) return;
    const view = editorRef.current?.getEditorRef()?.getView();
    if (!view) return;
    const { from, to } = view.state.selection;
    const text = from === to ? '' : view.state.doc.textBetween(from, to, '\n').trim();
    const root = containerRef.current;
    const rect = text && root?.querySelector(SELECTION_RECT_SELECTOR)?.getBoundingClientRect();
    const anchor = rect && rect.width ? rect : { left: event.clientX, top: event.clientY };
    if (text && root && anchor.left !== undefined && anchor.top !== undefined) {
      const bounds = root.getBoundingClientRect();
      setSelectionMenu({ text, left: Math.max(0, Math.min(bounds.width - 110, anchor.left - bounds.left + 34)), top: Math.max(0, anchor.top - bounds.top - 34) });
    } else setSelectionMenu(null);
    if (!text) lastPickedRef.current = '';
    if (!panelOpen || (parallelFocused ? parallelTab : panelTab) !== 'chat' || !text || text === lastPickedRef.current) return;
    lastPickedRef.current = text;
    const titre = text.length > PASSAGE_TITLE_LENGTH ? `${text.slice(0, PASSAGE_TITLE_LENGTH)}…` : text;
    window.dispatchEvent(new CustomEvent('piecemaker:chat-pick', { detail: { titre, nature: 'Passage', fichier: loaded.filePath, note: text } }));
  };

  const startCommentDraft = () => {
    const view = editorRef.current?.getEditorRef()?.getView();
    if (!view) return;
    const { from, to } = view.state.selection;
    if (from === to) return;
    beginCommentDraft(view, from, to, view.state.doc.textBetween(from, to, '\n').trim());
  };

  const startNoteCommentDraft = () => {
    const view = editorRef.current?.getEditorRef()?.getView();
    const selected = containerRef.current && footnoteSelection(containerRef.current);
    const range = view && selected && footnoteRefRange(view, selected.number);
    setNoteCommentAt(null);
    if (view && selected && range) beginCommentDraft(view, range.from, range.to, selected.quote);
  };

  const showNoteCommentButton = () => {
    const container = containerRef.current;
    const selected = container && footnoteSelection(container);
    const origin = container?.getBoundingClientRect();
    setNoteCommentAt(selected && origin ? { x: selected.rect.left - origin.left, y: selected.rect.top - origin.top - 32 } : null);
  };

  const beginCommentDraft = (view: EditorView, from: number, to: number, quote: string) => {
    if (readOnly) return;
    const type = view.state.schema.marks.comment;
    if (!type) return;
    let existingId: number | null = null;
    view.state.doc.nodesBetween(from, to, (node) => {
      const mark = node.marks.find((candidate) => candidate.type === type && candidate.attrs.commentId !== PENDING_COMMENT_ID);
      if (mark && existingId === null) existingId = mark.attrs.commentId;
    });
    if (existingId !== null) {
      setFocusedCommentId(existingId);
      openPanel('comments');
      return;
    }
    markPendingComment(view, null);
    view.dispatch(view.state.tr.addMark(from, to, type.create({ commentId: PENDING_COMMENT_ID })));
    commentDraftRangeRef.current = { from, to, text: view.state.doc.textBetween(from, to, '\n').trim() };
    setCommentDraft(quote);
    openPanel('comments');
  };

  const cancelCommentDraft = () => {
    const view = editorRef.current?.getEditorRef()?.getView();
    if (view) markPendingComment(view, null);
    setCommentDraft(null);
  };

  const commentsTabShown = panelOpen && (panelTab === 'comments' || parallelTab === 'comments');
  useEffect(() => {
    if (!commentsTabShown && commentDraft !== null) cancelCommentDraft();
  });

  const createDraftComment = (text: string) => {
    const view = editorRef.current?.getEditorRef()?.getView();
    if (!view) return;
    const comment = newComment(text, user?.username ?? 'Utilisateur');
    const range = commentDraftRangeRef.current;
    if (!markPendingComment(view, comment.id) && !(range && markCommentRange(view, range, comment.id))) return;
    storeComment(comment);
    setCommentDraft(null);
    setFocusedCommentId(comment.id);
    commentQuestions.askComment(comment);
  };

  const replyToComment = (parent: Comment, text: string) => {
    const reply = newComment(text, user?.username ?? 'Utilisateur', parent.id);
    storeComment(reply);
    commentQuestions.askReply(reply, parent);
  };

  const choose = async (commentId: number, optionId: string | null) => {
    const choice = choices[commentId];
    if (choosing || !choice || choice.selected === optionId) return;
    const epoch = documentEpochRef.current;
    setChoosing(true);
    try {
      if (!await flush() || epoch !== documentEpochRef.current) return;
      const view = editorRef.current?.getEditorRef()?.getView();
      if (!view) return;
      const { transaction, commands } = chooseCommentText(view.state, choice, optionId, savedChoices[commentId]);
      view.dispatch(transaction);
      pendingChoices.current = commands;
      userEditingRef.current = true;
      scheduleSave();
      await save();
    } catch (reason) {
      setError(shownError(reason));
    } finally {
      if (!pendingChoices.current.length) setChoosing(false);
    }
  };

  const showPassage = (text: string) => {
    const editor = editorRef.current?.getEditorRef();
    const view = editor?.getView();
    if (!editor || !view || !text) return false;
    const range = citationRangeInDoc(view.state.doc, text);
    if (!range) return false;
    editor.highlightRange(range.from, range.to);
    renderedDomContextRef.current?.findElementsForRange(range.from, range.to)[0]?.scrollIntoView({ block: 'center' });
    return true;
  };

  const showNote = (entry: SourceEntry) => {
    const editor = editorRef.current?.getEditorRef();
    const view = editor?.getView();
    if (!editor || !view) return;
    const match = sourceRanges(view.state.doc, [entry])[0];
    const note = containerRef.current && footnotePassages(containerRef.current, entry);
    const selection = note?.quote ?? (!match?.title && note?.title);
    if (!match?.quote && selection) {
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(selection);
      selection.startContainer.parentElement?.scrollIntoView({ block: 'center' });
      return;
    }
    const range = match && (match.quote ?? match.title ?? match.excerpt ?? match.reference);
    if (!range) {
      if (!showPassage(entry.quote || entry.excerpt)) setError('Citation introuvable dans le document.');
      return;
    }
    editor.highlightRange(range.from, range.to);
    renderedDomContextRef.current?.findElementsForRange(range.from, range.to)[0]?.scrollIntoView({ block: 'center' });
  };

  const resolveComment = (commentId: number, done = true) => {
    if (done) setFocusedCommentId(null);
    changeComments(commentsRef.current.map((comment) => comment.id === commentId ? { ...comment, done } : comment));
    userEditingRef.current = true;
    scheduleSave();
  };

  const panelContent = (tab: DocxPanelTab, second: boolean) => {
    if (!loaded) return null;
    if (tab === 'chat') return projectId ? <DocxChatTab key={loaded.filePath} projectId={projectId} path={loaded.filePath} demande={demandeChat} onDemandeEnvoyee={() => setDemandeChat(null)} /> : null;
    if (tab === 'outline') return <div ref={outlineHostRef} className="h-full" />;
    if (tab === 'custom') return projectPath ? <Suspense fallback={null}><ProjectCustomView key={projectPath} project={projectPath} /></Suspense> : null;
    const pending = review?.annotations.filter((edit) => edit.status === 'pending') ?? [];
    const revisionIds = new Set(pending.flatMap((edit) => [edit.del_w_id, edit.ins_w_id]));
    const native = trackedChanges.filter((entry) => entry.part !== BODY_PART || ![entry.revisionId, ...(entry.coalescedRevisionIds ?? [])].some((id) => revisionIds.has(String(id))));
    if (tab === 'comments') return (
      <DocxCommentsTab
        comments={comments}
        providerLabel={commentQuestions.providerLabel}
        model={commentQuestions.shownModel}
        modelOptions={commentQuestions.modelOptions}
        modelsLoading={commentQuestions.modelsLoading}
        onModelChange={commentQuestions.changeModel}
        askEnabled={commentQuestions.askEnabled}
        onAskEnabledChange={commentQuestions.changeAskEnabled}
        questions={commentQuestions.questions}
        partialAnswers={commentQuestions.partialAnswers}
        onSelect={(id) => { setFocusedCommentId(id); editorRef.current?.scrollToCommentId(id); }}
        onReply={replyToComment}
        onResolve={resolveComment}
        onReopen={(id) => resolveComment(id, false)}
        choices={choices}
        busy={choosing}
        onChoose={choose}
        readOnly={readOnly || acceptingAll}
        onAcceptAll={(native.length || pending.length) ? () => void acceptAll(native) : undefined}
        hasProposals={pending.length > 0}
        reviewPanel={projectId && !loaded.external && <DocxReviewPanel key={loaded.filePath} projectId={projectId} path={loaded.filePath}
          refreshKey={sourcesVersion} readOnly={readOnly || acceptingAll} editOriginal={unlocked} beforeChange={flush} onChanged={() => load()} onReviewChange={setReview}
          onView={(edit) => {
            const id = edit.ins_w_id ?? edit.del_w_id;
            if (id && editorRef.current?.getEditorRef()?.scrollToChangeId(Number(id))) return;
            showPassage(edit.inserted_text || edit.deleted_text);
          }} />}
        nativeRevisions={native.length > 0 && <DocxProposalsTab readOnly={readOnly || acceptingAll} trackedChanges={native} editorRef={editorRef} onResolve={(entry, action) => resolveTrackedChanges([entry], action)} />}
        resolvedHistory={review && <DocxReviewHistory annotations={review.annotations} versions={review.versions} />}
        resolvedHistoryCount={review?.annotations.filter((entry) => entry.status !== 'pending').length}
        draftQuote={commentDraft}
        onCreate={createDraftComment}
        onCancelDraft={cancelCommentDraft}
        focusedId={focusedCommentId}
      />
    );
    if (tab === 'fiche' && currentIdentityTarget?.kind === 'add') return <IdentityTab mode="add" text={currentIdentityTarget.text} onClose={backToParties} />;
    if (tab === 'fiche') return projectId && currentIdentityTarget?.kind === 'identity'
      ? <IdentityTab mode="open" text={currentIdentityTarget.text} consultation={{ projectId, text: currentIdentityTarget.text, offset: currentIdentityTarget.offset, part: currentIdentityTarget.part }} onClose={backToParties} />
      : <DocxParties projectId={projectId} />;
    if (tab === 'workflows') return projectId
      ? <DocxWorkflowsTab key={loaded.filePath} projectId={projectId} path={loaded.filePath} onCible={showPassage} onDemanderIa={(prompt) => {
        const chat = second ? ide?.parallel : ide;
        if (chat) setWorkflow({ prompt: prompt + '\n\nDocument ouvert dans l’IDE : ' + JSON.stringify(loaded.filePath), sessionId: chat.sessionId, instance: chat.instance });
        else setDemandeChat(prompt);
        openPanel('chat', second);
      }} />
      : null;
    const note = currentIdentityTarget?.kind === 'note' ? currentIdentityTarget : undefined;
    return projectId && <DocxSourcesPanel key={`${loaded.filePath}:${note?.type}:${note?.id}`} projectId={projectId} path={loaded.filePath} note={note} refreshKey={sourcesVersion} onOverview={setSourceEntries} onSelectNote={showNote} onClose={second ? () => setParallelTab('chat') : closeSidePanel} />;
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!isSelectorTarget(event.target, '[data-anonymize-selection]')) setSelectionMenu(null);
    noteDragStartRef.current = null;
    if (isSelectorTarget(event.target, FOOTNOTE_AREA_SELECTOR)) {
      event.stopPropagation();
      noteDragStartRef.current = { x: event.clientX, y: event.clientY };
      return;
    }
    if (isSelectorTarget(event.target, ADD_COMMENT_BUTTON_SELECTOR)) {
      event.preventDefault();
      event.stopPropagation();
      startCommentDraft();
      return;
    }
    markCommentOpenGesture(event);
  };

  const handleCommentsSidebarOpenChange = (open: boolean) => {
    if (replacingDocumentRef.current) return;
    if (!open) {
      setCommentsOpen(false);
      return;
    }
    if (commentsOpenFromClickRef.current) setCommentsOpen(true);
  };

  // La bande de titre Eigenpal est masquée (CSS) : seuls le bouton Volet, et
  // Fermer quand aucun onglet ni dialogue ne ferme déjà le document, restent,
  // à droite de la barre de mise en forme.
  const [toolbarHost, setToolbarHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !loadedPath) return undefined;
    const host = document.createElement('div');
    host.className = 'piecemaker-docx-toolbar-end';
    const place = () => {
      const bar = root.querySelector<HTMLElement>('[data-testid="formatting-bar"]');
      if (bar && bar.nextElementSibling !== host) bar.after(host);
    };
    place();
    setToolbarHost(host);
    const observer = new MutationObserver(place);
    observer.observe(root, { childList: true, subtree: true });
    return () => { observer.disconnect(); host.remove(); setToolbarHost(null); };
  }, [loadedPath]);

  const panelButtonClass = (active: boolean) => `relative rounded-md p-1.5 hover:bg-muted ${active ? 'bg-muted text-foreground' : 'text-muted-foreground'}`;

  const renderPanel = (second = false) => {
    const currentTab = second ? parallelTab : panelTab;
    return (
      <DocxSidePanel ide={second ? ide?.parallel : ide} tab={currentTab} provider={(!second && main?.selectedSession?.__provider) || selectedProvider} onTab={(tab) => {
        if (tab === 'sources' || tab === 'fiche') setIdentityLookup({ projectId, filePath: file.path, target: null });
        openPanel(tab, second);
      }} counts={{ comments: commentCount }}>
        {(!ide || currentTab !== 'chat') && panelContent(currentTab, second)}
      </DocxSidePanel>
    );
  };

  return (
    <>
    {loaded && ide?.visible && ide.target && createPortal(renderPanel(), ide.target)}
    {loaded && ide?.visible && ide.parallel?.target && createPortal(renderPanel(true), ide.parallel.target)}
    <div
      ref={containerRef}
      className={`piecemaker-docx-viewer relative flex flex-col bg-background ${isSidebar ? 'h-full w-full' : 'fixed inset-0 z-[9999]'}`}
      onKeyDownCapture={handleKeyDown}
      onPointerDownCapture={handlePointerDown}
      onMouseDownCapture={handleMouseDown}
      onClickCapture={handleClick}
      onMouseUp={(event) => {
        if (noteDragStartRef.current) selectFootnoteText(noteDragStartRef.current, { x: event.clientX, y: event.clientY });
        pickSelection(event);
        showNoteCommentButton();
      }}
      onKeyUp={pickSelection}
      onScrollCapture={() => { if (selectionMenu) setSelectionMenu(null); }}
    >
      {readOnly && <div className="border-b border-border px-3 py-2 text-sm">
        Pièce originale en lecture seule. <button type="button" className="underline" onClick={() => setUnlocked(true)}>Modifier cette pièce originale</button>
      </div>}
      {conflict && <div role="alert" className="border-b border-border px-3 py-2 text-sm">
        <p>Le document a été modifié ailleurs. Vos modifications restent dans l’éditeur.</p>
        <button type="button" onClick={() => { void reloadExternal(); }} className="mr-3 underline">Recharger la version du disque</button>
        <button type="button" onClick={() => { void overwriteExternal(); }} className="underline">Enregistrer ma version</button>
      </div>}
      {error && <p className="border-b border-border px-3 py-1.5 text-xs text-destructive">{error}</p>}
      {error && choosing && !conflict && <button type="button" className="self-start px-3 text-xs underline" onClick={() => { void reloadExternal(); }}>Recharger la version du disque</button>}
      {enAttente && <p role="status" className="border-b border-border px-3 py-1.5 text-xs text-muted-foreground">Enregistrement en attente. Nouvelle tentative automatique.</p>}
      {commentQuestions.notice && <p role="alert" className="border-b border-border px-3 py-1.5 text-xs text-destructive">{commentQuestions.notice}</p>}
      {loaded ? (
        <div className="relative flex min-h-0 flex-1">
        <DocxEditor
          ref={editorRef}
          documentBuffer={loaded.buffer}
          documentName={loaded.filePath.split(/[\\/]/).pop() || file.name}
          documentNameEditable={false}
          showFileOpen={false}
          mode={readOnly || acceptingAll ? 'viewing' : 'editing'}
          colorMode={isDarkMode ? 'dark' : 'light'}
          i18n={fr}
          author={user?.username}
          onChange={() => { scheduleSave(); refreshTrackedChanges(); }}
          onEditorViewReady={refreshTrackedChanges}
          onRenderedDomContextReady={(context) => { renderedDomContextRef.current = context; }}
          showOutline={outlineShown}
          showOutlineButton={false}
          commentsSidebarOpen={commentsOpen}
          onCommentsSidebarOpenChange={handleCommentsSidebarOpenChange}
          comments={comments}
          onCommentsChange={changeComments}
          onCommentDelete={commentQuestions.forgetComment}
          agentPanel={ide ? undefined : {
            open: panelOpen,
            onOpenChange: setPanelOpen,
            title: 'Document',
            icon: <PanelRight className="h-4 w-4" />,
            render: () => renderPanel(),
          }}
          style={{ flex: 1, minHeight: 0 }}
        />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">{error ? file.path : 'Chargement…'}</div>
      )}
      {toolbarHost && createPortal(
        <>
          {!ide && <button type="button" onClick={() => setPanelOpen((open) => !open)} className={panelButtonClass(panelOpen)} aria-pressed={panelOpen} aria-label="Volet" title="Ouvrir ou fermer le volet"><PanelRight className="h-4 w-4" /></button>}
          {!registerSave && <button type="button" onClick={() => { void close(); }} className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted" aria-label="Fermer" title="Fermer le document">✕</button>}
        </>,
        toolbarHost,
      )}
      {selectionMenu && <button type="button" data-anonymize-selection className="absolute z-[90] rounded-md border bg-popover px-2 py-1 text-xs shadow-sm"
        style={{ left: selectionMenu.left, top: selectionMenu.top }} onMouseDown={(event) => event.preventDefault()} onClick={() => {
          setIdentityLookup({ projectId, filePath: file.path, target: { kind: 'add', text: selectionMenu.text } });
          setSelectionMenu(null);
          openPanel('fiche');
        }}>Anonymiser</button>}
      {!readOnly && noteCommentAt && (
        <button type="button" onMouseDown={(event) => { event.preventDefault(); event.stopPropagation(); startNoteCommentDraft(); }} className="absolute z-[90] rounded-md border border-border bg-background px-2 py-1 text-xs shadow-sm hover:bg-muted" style={{ left: noteCommentAt.x, top: noteCommentAt.y }}>
          Commenter
        </button>
      )}
    </div>
    </>
  );
}
