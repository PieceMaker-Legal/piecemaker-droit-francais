import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { DocxEditor, type DocxEditorRef } from '@eigenpal/docx-editor-react';
import { parseDocx, type Document as DocxModel } from '@eigenpal/docx-editor-core';
import { toProseDoc } from '@eigenpal/docx-editor-core/prosemirror/conversion';
import { acceptChange, acceptChangeById, rejectChange, rejectChangeById } from '@eigenpal/docx-editor-core/prosemirror/commands';
import { extractTrackedChanges } from '@eigenpal/docx-editor-core/prosemirror/utils/extractTrackedChanges';
import type { RenderedDomContext } from '@eigenpal/docx-editor-core/plugin-api';
import { createComment } from '@eigenpal/docx-editor-core/prosemirror/commentOps';
import { createCommentIdAllocator, PENDING_COMMENT_ID, seedCommentAllocator } from '@eigenpal/docx-editor-core/prosemirror/commentIdAllocator';
import type { Comment } from '@eigenpal/docx-editor-core/types/content';
import { ListTree, MessageSquare, PanelRight } from 'lucide-react';
import type { EditorView } from 'prosemirror-view';
import '@eigenpal/docx-editor-react/styles.css';
import fr from '@eigenpal/docx-editor-i18n/fr';
import './docxDocumentViewer.css';

import { useAuth } from '@/modules/auth';
import { useCommentQuestions } from '@/piecemaker/docx/useCommentQuestions';
import { useCitationPassage } from '@/piecemaker/citations/citationPassage';
import { clearDocxCitationHighlight, highlightCitationInDocx } from '@/piecemaker/citations/docxPassage';
import { api, authenticatedFetch, identityTerms } from '@/shared/api';
import { DocxSaveContext } from '@/piecemaker/docx/pendingSaves';
import { useTheme } from '@/shared/context/ThemeContext';
import { DocxReviewPanel } from '@/modules/docx-review';
import { IdentityTab } from '@/piecemaker/editor-tabs/IdentityTab';
import { highlightIdentities } from '@/piecemaker/docx/identityHighlights';
import { documentTargetFromEvent, type DocumentTarget } from '@/piecemaker/docx/documentTarget';
import { DocxSourcesPanel } from '@/piecemaker/docx/DocxSourcesPanel';
import { DocxSidePanel, type DocxPanelTab } from '@/piecemaker/docx/DocxSidePanel';
import { DocxChatTab } from '@/piecemaker/docx/DocxChatTab';
import { DocxCommentsTab } from '@/piecemaker/docx/DocxCommentsTab';
import { DocxWorkflowsTab } from '@/piecemaker/docx/DocxWorkflowsTab';
import type { CodeEditorFile } from '@/shared/types';

const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const VERSION_POLL_MS = 1000;
const MISSING_FILE_MS = 10_000;
const SAVE_DEBOUNCE_MS = 800;
const COMMENTS_SIDEBAR_RESERVED_PX = 248;
const MIN_FIT_ZOOM = 0.6;
const MAX_FIT_ZOOM = 1;
const REVISION_MARK_SELECTOR = '.docx-insertion, .docx-deletion, [data-revision-id]';
const NARROW_VIEWER_WIDTH = 800;
const COMMENT_MARK_SELECTOR = '[data-comment-id]';
const MARKUP_MARK_SELECTOR = `${REVISION_MARK_SELECTOR}, ${COMMENT_MARK_SELECTOR}`;
const ADD_COMMENT_BUTTON_SELECTOR = 'button[style*="translate(-50%, -50%)"]';
const FOOTNOTE_AREA_SELECTOR = '.layout-footnote-area';
const SELECTION_RECT_SELECTOR = '[data-testid="selection-overlay"] > div';
const ADD_COMMENT_BUTTON_GAP_PX = 18;
const ADD_COMMENT_BUTTON_HALF_PX = 14;

function isMacPlatform() {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
}

function commentOpenShortcutLabel() {
  return isMacPlatform() ? '⌘-clic pour ouvrir le commentaire' : 'Ctrl-clic pour ouvrir le commentaire';
}

function isCommentOpenModifier(event: { metaKey: boolean; ctrlKey: boolean }) {
  return isMacPlatform() ? event.metaKey : event.ctrlKey;
}

function isSelectorTarget(target: EventTarget | null, selector: string) {
  return target instanceof Element && Boolean(target.closest(selector));
}

type TrackedChangeEntry = ReturnType<typeof extractTrackedChanges>['entries'][number];
type PagedEditorHandle = NonNullable<ReturnType<DocxEditorRef['getEditorRef']>>;
type TrackedChangeRange = { from: number; to: number };
type IdentityTarget = Extract<DocumentTarget, { kind: 'identity' }>;
type NoteTarget = Extract<DocumentTarget, { kind: 'note' }> & { documentPath: string };
type ViewerTarget = IdentityTarget | NoteTarget;
type IdentityLookupState = { projectId?: string; filePath: string; target: ViewerTarget | null };

function addRevisionId(raw: unknown, into: Set<number | string>) {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    into.add(raw);
    into.add(String(raw));
    return;
  }
  if (typeof raw === 'string' && raw !== '') {
    into.add(raw);
    const asNumber = Number(raw);
    if (Number.isFinite(asNumber)) into.add(asNumber);
  }
}

function trackedChangeActionFromButton(button: HTMLElement, card: Element) {
  const title = button.getAttribute('title') ?? '';
  if (/^(Accepter|Accept)$/i.test(title)) return 'accept' as const;
  if (/^(Refuser|Reject)$/i.test(title)) return 'reject' as const;
  const index = [...card.querySelectorAll<HTMLElement>('button')].indexOf(button);
  if (index === 0) return 'accept' as const;
  if (index === 1) return 'reject' as const;
  return null;
}

function pagedEditorViews(editor: PagedEditorHandle | null): EditorView[] {
  if (!editor) return [];
  const views: EditorView[] = [];
  const body = editor.getView();
  if (body) views.push(body);
  const headersAndFooters = editor.getHfPmViews?.();
  if (!headersAndFooters) return views;
  for (const view of headersAndFooters.values()) {
    if (view) views.push(view);
  }
  return views;
}

function collectEntryTargets(entry: TrackedChangeEntry, ids: Set<number | string>, ranges: TrackedChangeRange[]) {
  addRevisionId(entry.revisionId, ids);
  addRevisionId(entry.insertionRevisionId, ids);
  for (const id of entry.coalescedRevisionIds ?? []) addRevisionId(id, ids);
  if (entry.to > entry.from) ranges.push({ from: entry.from, to: entry.to });
}

function quotedCardSnippets(card: Element) {
  return [...card.querySelectorAll('span')]
    .map((element) => (element.textContent ?? '').replace(/^["«]|["»]$/g, '').trim())
    .filter(Boolean);
}

function matchTrackedChangeEntry(card: Element, container: HTMLElement, entries: TrackedChangeEntry[]) {
  if (entries.length === 1) return entries[0];
  const cards = [...container.querySelectorAll('.docx-tracked-change-card')];
  const index = cards.indexOf(card);
  if (index >= 0 && index < entries.length) return entries[index];
  const snippets = quotedCardSnippets(card);
  const haystack = card.textContent ?? '';
  const matches = entries.filter((entry) => {
    const parts = [entry.text, entry.deletedText].filter((part): part is string => Boolean(part));
    return parts.some((part) => haystack.includes(part) || snippets.some((snippet) => part.includes(snippet) || snippet.includes(part)));
  });
  return matches.length === 1 ? matches[0] : undefined;
}

function applyTrackedChangeCommand(views: EditorView[], action: 'accept' | 'reject', ids: Set<number | string>, ranges: TrackedChangeRange[]) {
  let applied = false;
  for (const view of views) {
    for (const id of ids) {
      const command = action === 'accept' ? acceptChangeById(id as number) : rejectChangeById(id as number);
      if (command(view.state, view.dispatch)) applied = true;
    }
  }
  if (applied) return true;
  for (const view of views) {
    for (const range of ranges) {
      const command = action === 'accept' ? acceptChange(range.from, range.to) : rejectChange(range.from, range.to);
      if (command(view.state, view.dispatch)) applied = true;
    }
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
  const reserved = container.querySelector('.docx-unified-sidebar') ? COMMENTS_SIDEBAR_RESERVED_PX : 0;
  const availableWidth = scroller.clientWidth - reserved;
  const layout = `${availableWidth}:${page.offsetWidth}`;
  if (availableWidth <= 0 || layout === lastLayout.current) return;
  lastLayout.current = layout;
  const previousZoom = editor.getZoom();
  const nextZoom = Math.min(MAX_FIT_ZOOM, Math.max(MIN_FIT_ZOOM, availableWidth / page.offsetWidth));
  const previousScrollTop = scroller.scrollTop;
  editor.setZoom(nextZoom);
  window.setTimeout(() => { scroller.scrollTop = previousScrollTop * nextZoom / previousZoom; }, 300);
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

function countThreads(comments: { parentId?: number | null }[]) {
  return comments.filter((comment) => comment.parentId == null).length;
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

function selectFootnoteText(start: { x: number; y: number }, end: { x: number; y: number }) {
  const from = document.caretRangeFromPoint?.(start.x, start.y);
  const to = document.caretRangeFromPoint?.(end.x, end.y);
  if (!from || !to || window.getSelection()?.toString()) return;
  window.getSelection()?.setBaseAndExtent(from.startContainer, from.startOffset, to.startContainer, to.startOffset);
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
  const [loaded, setLoaded] = useState<{ buffer: ArrayBuffer; version: number; filePath: string; artifact: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const commentsRef = useRef(comments);
  commentsRef.current = comments;
  const commentIdsRef = useRef(createCommentIdAllocator());
  const [commentDraft, setCommentDraft] = useState<string | null>(null);
  const commentDraftRangeRef = useRef<{ from: number; to: number; text: string } | null>(null);
  const noteDragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [noteCommentAt, setNoteCommentAt] = useState<{ x: number; y: number } | null>(null);
  const [focusedCommentId, setFocusedCommentId] = useState<number | null>(null);
  const commentCount = countThreads(comments);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<DocxPanelTab>('comments');
  const [demandeChat, setDemandeChat] = useState<string | null>(null);
  const outlineShown = panelOpen && panelTab === 'outline';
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
  }, [outlineShown]);
  const lastPickedRef = useRef('');
  const passage = useCitationPassage(file.path);
  const commentsOpenFromClickRef = useRef(false);
  const [revisionHint, setRevisionHint] = useState<{ x: number; y: number } | null>(null);
  const [identityLookup, setIdentityLookup] = useState<IdentityLookupState>(() => ({ projectId, filePath: file.path, target: null }));
  if (identityLookup.projectId !== projectId || identityLookup.filePath !== file.path) setIdentityLookup({ projectId, filePath: file.path, target: null });
  const currentIdentityTarget = identityLookup.projectId === projectId && identityLookup.filePath === file.path ? identityLookup.target : null;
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
      if (includeArtifact) query.set('includeArtifact', 'true');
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
    const current = (await response.json()) as { version: number; artifact?: boolean };
    return { filePath, version: current.version, artifact: Boolean(current.artifact) };
  }, [projectId]);

  const load = useCallback(async (discardChanges = false) => {
    if (!projectId) return;
    const epoch = documentEpochRef.current;
    if (loadingEpochRef.current === epoch) return;
    loadingEpochRef.current = epoch;
    try {
      const { filePath, version, artifact } = await fetchVersion(true);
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
      setError(null);
      if (editor && parsed) {
        setLoaded((current) => current && current.artifact !== artifact ? { ...current, artifact } : current);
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
      setLoaded({ buffer, version, filePath, artifact });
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
      setError(String(loadError));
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
    const snapshot = editor.save();
    void snapshot.catch(() => {});
    const operation = savePromiseRef.current.then(async () => {
      if (editVersion <= savedEditVersionRef.current) return true;
      try {
        const buffer = await snapshot;
        if (!buffer) throw new Error('Le document ne peut pas être enregistré.');
        const documentQuery = new URLSearchParams({ projectId: projectId ?? '', path: filePath });
        const response = await authenticatedFetch(`/api/piecemaker/docx-document?${documentQuery}`, {
          method: 'PUT',
          headers: { 'Content-Type': DOCX_MIME_TYPE, 'If-Match': String(versionRef.current) },
          body: buffer,
        });
        if (response.status === 409) {
          setConflict(true);
          return false;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const saved = (await response.json()) as { version: number };
        if (epoch === documentEpochRef.current && filePath === resolvedPathRef.current) {
          versionRef.current = saved.version;
        }
        savedEditVersionRef.current = editVersion;
        setConflict(false);
        setError(null);
        return true;
      } catch (saveError) {
        if (epoch === documentEpochRef.current) setError(String(saveError));
        return false;
      }
    });
    savePromiseRef.current = operation;
    void operation.then(() => { if (savePromiseRef.current === operation) savingRef.current = false; });
    return operation;
  }, [projectId]);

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
    if (!userEditingRef.current) return;
    editVersionRef.current += 1;
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => { void save(); }, SAVE_DEBOUNCE_MS);
  }, [save]);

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

  const openPanel = (tab: DocxPanelTab) => {
    setPanelTab(tab);
    setPanelOpen(true);
  };

  const commentQuestions = useCommentQuestions({
    projectId,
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
    try { await savePromiseRef.current; await load(true); } catch (loadError) { setError(String(loadError)); }
  };

  const overwriteExternal = async () => {
    if (!window.confirm('Remplacer la version du disque par vos modifications locales ?')) return;
    try {
      versionRef.current = (await fetchVersion()).version;
      await save();
    } catch (saveError) { setError(String(saveError)); }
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
    const mutationObserver = new MutationObserver(() => {
      fit();
      placeAddCommentButtonAboveSelection(container);
    });
    resizeObserver.observe(container);
    mutationObserver.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    fit();
    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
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

  const applyTrackedChangeButton = useCallback((event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('button');
    const card = button?.closest('.docx-tracked-change-card');
    if (!button || !card) return;
    const action = trackedChangeActionFromButton(button, card);
    if (!action) return;
    const editor = editorRef.current?.getEditorRef() ?? null;
    const views = pagedEditorViews(editor);
    if (views.length === 0) return;
    const container = event.currentTarget as HTMLElement;
    const ids = new Set<number | string>();
    const ranges: TrackedChangeRange[] = [];
    const targets = views.flatMap((view) => extractTrackedChanges(view.state).entries.map((entry) => ({ view, entry })));
    const entry = matchTrackedChangeEntry(card, container, targets.map((target) => target.entry));
    const owner = targets.find((target) => target.entry === entry);
    if (!entry || !owner) return;
    collectEntryTargets(entry, ids, ranges);
    if (!applyTrackedChangeCommand([owner.view], action, ids, ranges)) return;
    userEditingRef.current = true;
    editor?.relayout();
    scheduleSave();
  }, [scheduleSave]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !loaded) return undefined;
    const onClick = (event: MouseEvent) => applyTrackedChangeButton(event);
    container.addEventListener('click', onClick, true);
    return () => container.removeEventListener('click', onClick, true);
  }, [applyTrackedChangeButton, loaded]);

  const markUserEditing = () => { userEditingRef.current = true; };

  const markCommentOpenGesture = (event: { target: EventTarget | null; metaKey: boolean; ctrlKey: boolean }) => {
    commentsOpenFromClickRef.current = isSelectorTarget(event.target, REVISION_MARK_SELECTOR) && isCommentOpenModifier(event);
  };

  const revisionHintPosition = (event: { clientX: number; clientY: number }) => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    const x = (Number.isFinite(event.clientX) ? event.clientX : 0) - rect.left + 12;
    const y = (Number.isFinite(event.clientY) ? event.clientY : 0) - rect.top + 18;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 12, y: 18 };
    return { x, y };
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
    const target = documentTargetFromEvent(event, view, view, { ...context, zoom: editor.getZoom() }, caseIdentityTerms.projectId === projectId ? caseIdentityTerms.terms : []);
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
    if (!isCommentOpenModifier(event) || !(event.target instanceof Element)) return false;
    const id = Number(event.target.closest(COMMENT_MARK_SELECTOR)?.getAttribute('data-comment-id'));
    if (!Number.isFinite(id) || id === PENDING_COMMENT_ID) return false;
    setFocusedCommentId(id);
    openPanel('comments');
    return true;
  };

  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (openCommentFromClick(event)) return;
    openSourceFromEvent(event.nativeEvent);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    markUserEditing();
    if (event.key === 'Enter' || event.key === ' ') openSourceFromEvent(event.nativeEvent);
  };

  const closeSidePanel = () => {
    setIdentityLookup({ projectId, filePath: file.path, target: null });
    editorRef.current?.getEditorRef()?.getView()?.focus();
  };

  const pickSelection = (event: { target: EventTarget | null }) => {
    if (!panelOpen || panelTab !== 'chat' || !loaded || isSelectorTarget(event.target, '[data-docx-side-panel]')) return;
    const view = editorRef.current?.getEditorRef()?.getView();
    if (!view) return;
    const { from, to } = view.state.selection;
    const text = view.state.doc.textBetween(from, to, '\n').trim();
    if (!text || text === lastPickedRef.current) return;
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

  const commentsTabShown = panelOpen && panelTab === 'comments';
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

  const resolveComment = (commentId: number) => {
    changeComments(commentsRef.current.map((comment) => comment.id === commentId ? { ...comment, done: true } : comment));
    userEditingRef.current = true;
    scheduleSave();
  };

  const panelContent = () => {
    if (!loaded) return null;
    if (panelTab === 'chat') return projectId ? <DocxChatTab key={loaded.filePath} projectId={projectId} path={loaded.filePath} demande={demandeChat} onDemandeEnvoyee={() => setDemandeChat(null)} /> : null;
    if (panelTab === 'outline') return <div ref={outlineHostRef} className="h-full" />;
    if (panelTab === 'comments') return (
      <DocxCommentsTab
        comments={comments}
        providerLabel={commentQuestions.providerLabel}
        askEnabled={commentQuestions.askEnabled}
        onAskEnabledChange={commentQuestions.changeAskEnabled}
        questions={commentQuestions.questions}
        partialAnswers={commentQuestions.partialAnswers}
        onSelect={(id) => { setFocusedCommentId(id); editorRef.current?.scrollToCommentId(id); }}
        onReply={replyToComment}
        onResolve={resolveComment}
        draftQuote={commentDraft}
        onCreate={createDraftComment}
        onCancelDraft={cancelCommentDraft}
        focusedId={focusedCommentId}
      />
    );
    if (panelTab === 'fiche') return projectId && currentIdentityTarget?.kind === 'identity'
      ? <IdentityTab mode="open" text={currentIdentityTarget.text} consultation={{ projectId, text: currentIdentityTarget.text, offset: currentIdentityTarget.offset, part: currentIdentityTarget.part }} onClose={closeSidePanel} />
      : <p className="p-4 text-center text-sm text-muted-foreground">Cliquez sur un nom surligné dans le document pour afficher sa fiche.</p>;
    if (panelTab === 'workflows') return projectId
      ? <DocxWorkflowsTab key={loaded.filePath} projectId={projectId} path={loaded.filePath} onCible={(texte) => highlightCitationInDocx(pagedEditorViews(editorRef.current?.getEditorRef() ?? null), texte)} onDemanderIa={(prompt) => { setDemandeChat(prompt); openPanel('chat'); }} />
      : null;
    if (panelTab === 'sources') return projectId && currentIdentityTarget?.kind === 'note'
      ? <DocxSourcesPanel key={`${file.path}:${currentIdentityTarget.type}:${currentIdentityTarget.id}`} projectId={projectId} path={currentIdentityTarget.documentPath} note={currentIdentityTarget} onClose={closeSidePanel} />
      : <p className="p-4 text-center text-sm text-muted-foreground">Cliquez sur un appel de note dans le document pour afficher ses sources.</p>;
    return projectId ? <DocxReviewPanel key={`${projectId}:${loaded.filePath}`} projectId={projectId} path={loaded.filePath} beforeChange={flush} onChanged={() => load()}
      onView={(edit) => { const id = edit.ins_w_id ?? edit.del_w_id; if (id) editorRef.current?.getEditorRef()?.scrollToChangeId(Number(id)); }} /> : null;
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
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

  const handlePointerOver = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isSelectorTarget(event.target, MARKUP_MARK_SELECTOR)) return;
    const nextHint = revisionHintPosition(event);
    if (nextHint) setRevisionHint(nextHint);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!revisionHint || !isSelectorTarget(event.target, MARKUP_MARK_SELECTOR)) return;
    const nextHint = revisionHintPosition(event);
    if (nextHint) setRevisionHint(nextHint);
  };

  const handlePointerOut = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isSelectorTarget(event.relatedTarget, MARKUP_MARK_SELECTOR)) return;
    if (isSelectorTarget(event.target, MARKUP_MARK_SELECTOR)) setRevisionHint(null);
  };

  const handleCommentsSidebarOpenChange = (open: boolean) => {
    if (replacingDocumentRef.current) return;
    if (!open) {
      setCommentsOpen(false);
      return;
    }
    if (commentsOpenFromClickRef.current) setCommentsOpen(true);
  };

  const panelButtonClass = (active: boolean) => `relative rounded-md p-1.5 hover:bg-muted ${active ? 'bg-muted text-foreground' : 'text-muted-foreground'}`;
  const revisionShortcut = commentOpenShortcutLabel();

  return (
    <div
      ref={containerRef}
      className={`piecemaker-docx-viewer relative flex flex-col bg-background ${isSidebar ? 'h-full w-full' : 'fixed inset-0 z-[9999]'}`}
      onKeyDownCapture={handleKeyDown}
      onPointerDownCapture={handlePointerDown}
      onMouseDownCapture={handleMouseDown}
      onClickCapture={handleClick}
      onPointerOverCapture={handlePointerOver}
      onPointerMoveCapture={handlePointerMove}
      onPointerOutCapture={handlePointerOut}
      onMouseUp={(event) => {
        if (noteDragStartRef.current) selectFootnoteText(noteDragStartRef.current, { x: event.clientX, y: event.clientY });
        pickSelection(event);
        showNoteCommentButton();
      }}
      onKeyUp={pickSelection}
    >
      {conflict && <div role="alert" className="border-b border-border px-3 py-2 text-sm">
        <p>Le document a été modifié ailleurs. Vos modifications restent dans l’éditeur.</p>
        <button type="button" onClick={() => { void reloadExternal(); }} className="mr-3 underline">Recharger la version du disque</button>
        <button type="button" onClick={() => { void overwriteExternal(); }} className="underline">Enregistrer ma version</button>
      </div>}
      {error && <p className="border-b border-border px-3 py-1.5 text-xs text-destructive">{error}</p>}
      {commentQuestions.notice && <p role="alert" className="border-b border-border px-3 py-1.5 text-xs text-destructive">{commentQuestions.notice}</p>}
      {loaded ? (
        <div className="relative flex min-h-0 flex-1">
        <DocxEditor
          ref={editorRef}
          documentBuffer={loaded.buffer}
          documentName={loaded.filePath.split(/[\\/]/).pop() || file.name}
          documentNameEditable={false}
          showFileOpen={false}
          mode="editing"
          colorMode={isDarkMode ? 'dark' : 'light'}
          i18n={fr}
          author={user?.username}
          onChange={scheduleSave}
          onRenderedDomContextReady={(context) => { renderedDomContextRef.current = context; }}
          showOutline={outlineShown}
          showOutlineButton={false}
          commentsSidebarOpen={commentsOpen}
          onCommentsSidebarOpenChange={handleCommentsSidebarOpenChange}
          comments={comments}
          onCommentsChange={changeComments}
          onCommentDelete={commentQuestions.forgetComment}
          renderLogo={() => (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setPanelOpen((open) => !open)} className={panelButtonClass(panelOpen)} aria-pressed={panelOpen} aria-label="Volet" title="Ouvrir ou fermer le volet"><PanelRight className="h-4 w-4" /></button>
              <button type="button" onClick={() => openPanel('outline')} className={panelButtonClass(panelOpen && panelTab === 'outline')} aria-pressed={panelOpen && panelTab === 'outline'} aria-label="Table des matières" title="Table des matières"><ListTree className="h-4 w-4" /></button>
              <button type="button" onClick={() => openPanel('comments')} className={panelButtonClass(panelOpen && panelTab === 'comments')} aria-pressed={panelOpen && panelTab === 'comments'} aria-label="Commentaires" title="Commentaires"><MessageSquare className="h-4 w-4" />{commentCount > 0 && <span className="absolute -right-1 -top-1 min-w-[16px] rounded-full bg-primary px-1 text-center text-[10px] font-medium leading-4 text-primary-foreground">{commentCount}</span>}</button>
            </div>
          )}
          renderTitleBarRight={() => (
            <div className="flex items-center gap-2">
              {loaded.artifact && <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-foreground">Artéfact</span>}
              <button type="button" onClick={() => { void close(); }} className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted" aria-label="Fermer">✕</button>
            </div>
          )}
          agentPanel={{
            open: panelOpen,
            onOpenChange: setPanelOpen,
            title: 'Document',
            icon: <PanelRight className="h-4 w-4" />,
            render: () => (
              <DocxSidePanel tab={panelTab} onTab={setPanelTab} counts={{ comments: commentCount }}>
                {panelContent()}
              </DocxSidePanel>
            ),
          }}
          style={{ flex: 1, minHeight: 0 }}
        />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">{error ? file.path : 'Chargement…'}</div>
      )}
      {noteCommentAt && (
        <button type="button" onMouseDown={(event) => { event.preventDefault(); event.stopPropagation(); startNoteCommentDraft(); }} className="absolute z-[90] rounded-md border border-border bg-background px-2 py-1 text-xs shadow-sm hover:bg-muted" style={{ left: noteCommentAt.x, top: noteCommentAt.y }}>
          Commenter
        </button>
      )}
      {revisionHint && (
        <div className="docx-revision-shortcut-hint" style={{ left: revisionHint.x, top: revisionHint.y }} role="tooltip">
          {revisionShortcut}
        </div>
      )}
    </div>
  );
}
