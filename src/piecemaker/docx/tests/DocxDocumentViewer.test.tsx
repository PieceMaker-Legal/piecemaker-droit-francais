import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { IdeContext } from '@/piecemaker/editor-tabs/IdeContext';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, test, vi } from 'vitest';
import { schema } from '@eigenpal/docx-editor-core/prosemirror';
import { acceptChangeById, rejectChangeById } from '@eigenpal/docx-editor-core/prosemirror/commands';
import { extractTrackedChanges } from '@eigenpal/docx-editor-core/prosemirror/utils/extractTrackedChanges';
import type { RenderedDomContext } from '@eigenpal/docx-editor-core/plugin-api';
import { formatDate } from '@eigenpal/docx-editor-core/utils/comments';
import { EditorState } from 'prosemirror-state';

import { ProjectArtifactDialog } from '@/modules/piecemaker-artifacts';
import DocxDocumentViewer from '@/piecemaker/docx/DocxDocumentViewer';
import { documentTargetFromEvent } from '@/piecemaker/docx/documentTarget';
import { api, artifactsApi, authenticatedFetch } from '@/shared/api';

const docxSave = vi.hoisted(() => vi.fn<() => Promise<ArrayBuffer>>());
const editorFocus = vi.hoisted(() => vi.fn());
const selectedText = vi.hoisted(() => ({ value: '' }));
const selectedCommentId = vi.hoisted(() => ({ value: null as number | null }));
const scrollToCommentId = vi.hoisted(() => vi.fn());
const scrollToChangeId = vi.hoisted(() => vi.fn());
const footerViews = vi.hoisted(() => new Map<string, unknown>());
const addMarkCalls = vi.hoisted(() => vi.fn());

vi.mock('@/piecemaker/docx/documentTarget', () => ({ documentTargetFromEvent: vi.fn() }));

vi.mock('@/shared/api', () => ({
  api: { readFileBlob: vi.fn() },
  docxReviewRequest: vi.fn(async () => ({ versions: [], annotations: [], choices: {} })),
  artifactsApi: { creator: vi.fn(), detail: vi.fn() },
  authenticatedFetch: vi.fn(),
  identityTerms: vi.fn(async () => []),
}));

vi.mock('@/modules/plugins', () => ({ PluginIcon: ({ pluginName }: { pluginName: string }) => <svg data-plugin={pluginName} /> }));

vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({
  SessionTab: ({ id }: { id: string }) => <p>Session {id}</p>,
}));

vi.mock('@/modules/chat', () => ({ ChatInterface: () => <p>nouveau chat</p> }));
vi.mock('@/shared/context/WebSocketContext', () => ({ useWebSocket: () => ({ ws: null, sendMessage: vi.fn() }) }));
vi.mock('@/shared/context/UiPreferencesContext', () => ({ useUiPreferences: () => ({}) }));

vi.mock('@/shared/context/ThemeContext', () => ({
  useTheme: () => ({ isDarkMode: false }),
}));

vi.mock('@/modules/project-workspace/context/ProjectsStateContext', () => ({
  useOptionalProjectMainState: () => ({ selectedSession: null }),
  useProjectMainState: () => ({ selectedProject: null, openSettings: vi.fn() }),
}));

vi.mock('@/modules/auth', () => ({
  useAuth: () => ({ user: { username: 'Jean Dupont' } }),
}));

vi.mock('@eigenpal/docx-editor-core/prosemirror/commands', () => ({
  acceptChange: vi.fn(() => () => false),
  rejectChange: vi.fn(() => () => false),
  acceptChangeById: vi.fn(() => () => true),
  rejectChangeById: vi.fn(() => () => true),
}));

vi.mock('@eigenpal/docx-editor-core/prosemirror/utils/extractTrackedChanges', () => ({
  extractTrackedChanges: vi.fn(() => ({
    entries: [{ type: 'insertion', text: 'ajout', author: 'Jean', revisionId: 7, from: 1, to: 6 }],
    commentToRevision: new Map(),
  })),
}));

vi.mock('@eigenpal/docx-editor-react', async () => {
  const React = await import('react');
  const emptyMarks = { marks: () => [], nodeAfter: null, nodeBefore: null };
  const commentType = { create: (attrs: unknown) => attrs };
  const insertionType = { name: 'insertion' };
  const revisionText = { type: { name: 'text' }, attrs: {}, isInline: true, isText: true, text: 'ajout', nodeSize: 5, marks: [{ type: insertionType, attrs: { revisionId: 7, author: 'Jean', date: '2026-01-15T10:00:00Z' } }] };
  const noteRef = { type: { name: 'text' }, attrs: {}, isInline: true, isText: true, text: '1', nodeSize: 1, marks: [{ type: { name: 'footnoteRef' }, attrs: { id: 7, noteType: 'footnote' } }] };
  const view = {
    state: {
      selection: { $from: emptyMarks, from: 1, to: 9 },
      storedMarks: null,
      doc: {
        content: { size: 100 },
        textBetween: () => selectedText.value,
        descendants: (visit: (node: unknown, position: number) => void) => { visit(revisionText, 1); visit(noteRef, 10); },
        nodesBetween: (_from: number, _to: number, visit: (node: { marks: unknown[] }) => void) => visit({ marks: selectedCommentId.value === null ? [] : [{ type: commentType, attrs: { commentId: selectedCommentId.value } }] }),
      },
      schema: { marks: { comment: commentType, insertion: insertionType } },
      tr: { addMark(...args: unknown[]) { addMarkCalls(...args); return this; } },
    },
    dispatch: vi.fn(),
    focus: editorFocus,
    dom: null as HTMLElement | null,
  };
  return {
    DocxEditor: React.forwardRef<
      { save: () => Promise<ArrayBuffer>; getZoom: () => number; getComments: () => []; getEditorRef: () => unknown },
      {
        documentName: string;
        commentsSidebarOpen?: boolean;
        showOutline?: boolean;
        onChange: () => void;
        onEditorViewReady?: (view: unknown) => void;
        onCommentsChange: (comments: { id: number; parentId?: number; content: [] }[]) => void;
        onCommentsSidebarOpenChange?: (open: boolean) => void;
        onRenderedDomContextReady?: (context: RenderedDomContext) => void;
        agentPanel?: { open?: boolean; render: (ctx: { close: () => void }) => React.ReactNode };
      }
    >((props, ref) => {
      const renderedDomContext = React.useMemo(() => ({
        pagesContainer: document.createElement('div'),
        zoom: 1,
        getCoordinatesForPosition: () => null,
        findElementsForRange: () => [],
        getRectsForRange: () => [],
        getContainerOffset: () => ({ x: 0, y: 0 }),
      }) as RenderedDomContext, []);
      const onRenderedDomContextReady = props.onRenderedDomContextReady;
      React.useImperativeHandle(ref, () => ({
        save: docxSave,
        getZoom: () => 1,
        getComments: () => [],
        scrollToCommentId,
        getEditorRef: () => ({
          getView: () => view,
          getHfPmViews: () => footerViews,
          relayout: vi.fn(),
          scrollToChangeId,
          highlightRange: vi.fn(),
        }),
      }));
      React.useEffect(() => { onRenderedDomContextReady?.(renderedDomContext); }, [onRenderedDomContextReady, renderedDomContext]);
      React.useEffect(() => { props.onEditorViewReady?.(view); }, []);
      return (
        <>
          <section data-testid="docx-editor">
          <div data-testid="formatting-bar" />
          {props.commentsSidebarOpen && <aside aria-label="Commentaires Word" />}
          {props.showOutline && <nav aria-label="Plan Eigenpal" />}
          <button type="button" onClick={props.onChange}>{props.documentName}</button>
          <span data-testid="identity-trigger">texte surligné</span>
          <div ref={(element) => { view.dom = element; }} data-testid="eigenpal-body-view"><span data-testid="note-trigger">note native</span></div>
          <button type="button" onClick={() => props.onCommentsChange([{ id: 1, content: [] }, { id: 2, content: [] }, { id: 3, parentId: 1, content: [] }])}>emit-comments</button>
          <button type="button" style={{ transform: 'translate(-50%, -50%)' }} onMouseDown={() => props.onCommentsSidebarOpenChange?.(true)}>add-comment</button>
          <span
            className="docx-insertion"
            data-revision-id="7"
            data-pm-start="1"
            data-pm-end="6"
            onClick={() => props.onCommentsSidebarOpenChange?.(true)}
          >
            ajout
          </span>
          </section>
          {props.agentPanel?.open && <aside aria-label="Volet Word">{props.agentPanel.render({ close: () => undefined })}</aside>}
        </>
      );
    }),
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  docxSave.mockResolvedValue(new Uint8Array([1, 2, 3]).buffer);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.mocked(api.readFileBlob).mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200 }));
  vi.mocked(acceptChangeById).mockImplementation(() => () => true);
  vi.mocked(rejectChangeById).mockImplementation(() => () => true);
  vi.mocked(extractTrackedChanges).mockReturnValue({ entries: [], commentToRevision: new Map() });
  vi.mocked(documentTargetFromEvent).mockReturnValue(undefined);
  scrollToChangeId.mockImplementation(() => true);
  footerViews.clear();
  localStorage.setItem('piecemaker-docx-panel-tabs', JSON.stringify(['comments', 'outline', 'fiche', 'sources', 'workflows']));
});

afterEach(() => {
  vi.useRealTimers();
});

test('opens the identity consultation beside the mounted DOCX and closes back to it', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  vi.mocked(documentTargetFromEvent).mockReturnValueOnce({ kind: 'identity', text: 'Jean Dupont', offset: 4, part: 'body' })
    .mockReturnValueOnce({ kind: 'identity', text: 'Société Exemple SAS', offset: 1, part: 'body' });
  const opened: CustomEvent[] = [];
  const onOpen = (event: Event) => { opened.push(event as CustomEvent); };
  window.addEventListener('piecemaker:identity-open', onOpen);
  try {
    render(<DocxDocumentViewer file={{ name: 'document-fictif.docx', path: '/case/document-fictif.docx' }} projectId="project-fictif" isSidebar onClose={() => undefined} />);
    await screen.findByRole('button', { name: 'document-fictif.docx' });
    const mountedEditor = screen.getByTestId('docx-editor');

    fireEvent.click(screen.getByTestId('identity-trigger'));
    await vi.waitFor(() => assert.equal(opened[0]?.detail.consultation.text, 'Jean Dupont'));
    await screen.findByRole('status');
    assert.equal(opened[0].detail.consultation.projectId, 'project-fictif');
    assert.equal(screen.getByTestId('docx-editor'), mountedEditor);
    assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 0);

    fireEvent.click(screen.getByTestId('identity-trigger'));
    await vi.waitFor(() => assert.equal(opened.at(-1)?.detail.consultation.text, 'Société Exemple SAS'));

    act(() => opened.at(-1)?.detail.onClose());
    await screen.findByRole('button', { name: 'Volet' });
    assert.equal(screen.queryByRole('status'), null);
    assert.equal(editorFocus.mock.calls.length, 1);
    assert.equal(screen.getByTestId('docx-editor'), mountedEditor);
    assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 0);
  } finally {
    window.removeEventListener('piecemaker:identity-open', onOpen);
  }
});

test('clears the identity consultation when the DOCX changes', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  vi.mocked(documentTargetFromEvent).mockReturnValueOnce({ kind: 'identity', text: 'Jean Dupont', offset: 4, part: 'body' });
  const view = render(<DocxDocumentViewer file={{ name: 'document-a.docx', path: '/case/document-a.docx' }} projectId="project-fictif" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'document-a.docx' });
  fireEvent.click(screen.getByTestId('identity-trigger'));
  await screen.findByRole('status');

  view.rerender(<DocxDocumentViewer file={{ name: 'document-b.docx', path: '/case/document-b.docx' }} projectId="project-fictif" isSidebar onClose={() => undefined} />);

  assert.equal(screen.queryByRole('status'), null);
});

test('opens the note source panel from the keyboard without changing the document', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ status: 'ordinary', sources: [] }), { status: 200 }));
  vi.mocked(documentTargetFromEvent).mockReturnValueOnce({ kind: 'note', part: 'body', type: 'footnote', id: 7 });
  render(<DocxDocumentViewer file={{ name: 'document-fictif.docx', path: '/case/document-fictif.docx' }} projectId="project-fictif" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'document-fictif.docx' });

  fireEvent.keyDown(screen.getByTestId('note-trigger'), { key: 'Enter' });

  await screen.findByText('Aucune source associée à cette note.');
  assert.equal(vi.mocked(documentTargetFromEvent).mock.calls[0][0] instanceof KeyboardEvent, true);
  assert.equal(screen.getByTestId('docx-editor') !== null, true);
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 0);
});

test('saves one pending edit once when the identity consultation opens', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => (
    options?.method === 'PUT'
      ? new Response(JSON.stringify({ version: 2 }), { status: 200 })
      : new Response(JSON.stringify({ version: 1 }), { status: 200 })
  ));
  vi.mocked(documentTargetFromEvent).mockReturnValueOnce({ kind: 'identity', text: 'Jean Dupont', offset: 4, part: 'body' });
  render(<DocxDocumentViewer file={{ name: 'document-fictif.docx', path: '/case/document-fictif.docx' }} projectId="project-fictif" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'document-fictif.docx' });
  vi.useFakeTimers();

  fireEvent.pointerDown(screen.getByRole('button', { name: 'document-fictif.docx' }));
  fireEvent.click(screen.getByRole('button', { name: 'document-fictif.docx' }));
  fireEvent.click(screen.getByTestId('identity-trigger'));
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });

  assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 1);
});

test('opens and saves a DOCX linked through an encoded Markdown href', async () => {
  const actualPath = '/dossiers/Dossier Exemple/Résumé du dossier.docx';
  const encodedPath = '/dossiers/Dossier%20Exemple/R%C3%A9sum%C3%A9%20du%20dossier.docx';
  const requestedPaths: string[] = [];

  vi.mocked(authenticatedFetch).mockImplementation(async (url, options) => {
    const filePath = new URL(url, 'http://localhost').searchParams.get('path');
    requestedPaths.push(filePath ?? '');
    if (options?.method === 'PUT') return new Response(JSON.stringify({ version: 2 }), { status: 200 });
    return new Response(JSON.stringify({ version: 1 }), { status: filePath === actualPath ? 200 : 400 });
  });

  render(<DocxDocumentViewer file={{ name: encodedPath.split('/').pop() ?? '', path: encodedPath }} projectId="project-1" isSidebar onClose={() => undefined} />);

  const editor = await screen.findByRole('button', { name: 'Résumé du dossier.docx' }, { timeout: 5000 });
  assert.deepEqual(requestedPaths.slice(0, 2), [encodedPath, actualPath]);
  assert.deepEqual(vi.mocked(api.readFileBlob).mock.calls[0], ['project-1', actualPath]);

  vi.useFakeTimers();
  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });

  const lastCall = vi.mocked(authenticatedFetch).mock.calls.at(-1);
  assert.equal(new URL(lastCall?.[0] ?? '', 'http://localhost').searchParams.get('path'), actualPath);
  assert.equal(lastCall?.[1]?.method, 'PUT');
});

test('keeps loading while the document is still being written', async () => {
  vi.useFakeTimers();
  let exists = false;
  vi.mocked(authenticatedFetch).mockImplementation(async () => (
    exists
      ? new Response(JSON.stringify({ version: 1 }), { status: 200 })
      : new Response(JSON.stringify({ error: 'File not found' }), { status: 404 })
  ));
  vi.mocked(api.readFileBlob).mockImplementation(async () => (
    exists
      ? new Response(new Uint8Array([1, 2, 3]), { status: 200 })
      : new Response('', { status: 404 })
  ));

  render(<DocxDocumentViewer file={{ name: 'bonjour.docx', path: 'bonjour.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await act(async () => { await Promise.resolve(); });
  assert.equal(screen.getByText('Chargement…').textContent, 'Chargement…');
  assert.equal(screen.queryByText(/HTTP 404/), null);

  exists = true;
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  assert.equal(screen.getByRole('button', { name: 'bonjour.docx' }).textContent, 'bonjour.docx');
});

test('keeps a literal percent sequence when that file exists', async () => {
  const filePath = '/case/report%20draft.docx';
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));

  render(<DocxDocumentViewer file={{ name: 'report%20draft.docx', path: filePath }} projectId="project-1" isSidebar onClose={() => undefined} />);

  await screen.findByRole('button', { name: 'report%20draft.docx' });
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.length, 1);
  assert.deepEqual(vi.mocked(api.readFileBlob).mock.calls[0], ['project-1', filePath]);
});

test('tracked insertions are muted blue without highlight; deletions are muted red strikethrough', () => {
  const css = readFileSync('src/piecemaker/docx/docxDocumentViewer.css', 'utf8');
  assert.match(css, /--docx-revision-ins:\s*#496b93/);
  assert.match(css, /--docx-revision-del:\s*#a45b5b/);
  assert.match(css, /\.docx-insertion[\s\S]*color:\s*var\(--docx-revision-ins\)/);
  assert.match(css, /\.docx-insertion[\s\S]*background-color:\s*transparent/);
  assert.match(css, /\.docx-insertion[\s\S]*text-decoration:\s*underline/);
  assert.match(css, /\.docx-deletion[\s\S]*color:\s*var\(--docx-revision-del\)/);
  assert.match(css, /\.docx-deletion[\s\S]*background-color:\s*transparent/);
  assert.match(css, /\.docx-deletion[\s\S]*text-decoration:\s*line-through/);
  assert.match(css, /\.docx-unified-sidebar[\s\S]*display:\s*none/);
});

test('keeps paragraph borders inside their paginated fragment', () => {
  const css = readFileSync('src/piecemaker/docx/docxDocumentViewer.css', 'utf8');
  assert.match(css, /\.paged-editor__pages \.layout-paragraph-border\s*\{\s*top:\s*0 !important;\s*bottom:\s*0 !important;/);
});

test('shows the number of comment threads on the comments tab, the chat being active by default', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));

  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);

  await screen.findByRole('tab', { name: /Commentaires/ });
  fireEvent.click(screen.getByRole('button', { name: 'emit-comments' }));

  const commentsTab = screen.getByRole('tab', { name: /Commentaires/ });
  assert.equal(commentsTab.textContent, '2');
  assert.equal(commentsTab.getAttribute('aria-label'), 'Commentaires 2');
  assert.equal(commentsTab.getAttribute('aria-selected'), 'false');
  assert.equal(screen.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected'), 'true');
});

test('the panel starts with the chat alone; the + button pins a tab, which can be closed', async () => {
  localStorage.removeItem('piecemaker-docx-panel-tabs');
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);

  const tablist = await screen.findByRole('tablist', { name: 'Volet du document' });
  assert.deepEqual(within(tablist).getAllByRole('tab').map((tab) => tab.getAttribute('aria-label')), ['Chat']);
  assert.equal(screen.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected'), 'true');

  fireEvent.click(screen.getByRole('button', { name: 'Ajouter un onglet' }));
  assert.ok(screen.getByRole('menuitem', { name: /Vue personnalisée/ }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Plan' }));
  assert.equal(screen.getByRole('tab', { name: 'Plan' }).getAttribute('aria-selected'), 'true');
  assert.deepEqual(JSON.parse(localStorage.getItem('piecemaker-docx-panel-tabs')!), ['outline']);

  fireEvent.click(screen.getByRole('button', { name: 'Fermer l’onglet Plan' }));
  assert.equal(screen.queryByRole('tab', { name: 'Plan' }), null);
  assert.equal(screen.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected'), 'true');
  assert.deepEqual(JSON.parse(localStorage.getItem('piecemaker-docx-panel-tabs')!), []);
});

test('only the panel button, then close, sit at the end of the formatting bar', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));

  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);

  const toggle = await screen.findByRole('button', { name: 'Volet' });
  const end = screen.getByTestId('formatting-bar').nextElementSibling;
  assert.ok(end?.contains(toggle));
  assert.ok(end?.contains(screen.getByRole('button', { name: 'Fermer' })));
  assert.equal(screen.queryByRole('button', { name: 'Table des matières' }), null);
  assert.equal(screen.queryByRole('button', { name: 'Commentaires' }), null);
});

test('a plain click on a tracked change opens comments', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));

  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);

  await screen.findByRole('button', { name: 'Volet' });
  const revision = screen.getByText('ajout');

  fireEvent.pointerDown(revision);
  fireEvent.mouseDown(revision);
  fireEvent.click(revision);
  assert.ok(screen.getByRole('complementary', { name: 'Commentaires Word' }));
});

test('un clic simple sur un commentaire ouvre Commentaires, un clic ordinaire garde le Plan', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  const plan = await screen.findByRole('tab', { name: 'Plan' });
  fireEvent.click(plan);
  const mark = screen.getByTestId('eigenpal-body-view');
  fireEvent.click(mark);
  assert.equal(plan.getAttribute('aria-selected'), 'true');
  mark.dataset.commentId = '0';
  fireEvent.click(mark);
  assert.equal(screen.getByRole('tab', { name: /Commentaires/ }).getAttribute('aria-selected'), 'true');
});

test.each(['Valider', 'Tout valider'])('%s applique les révisions et enregistre', async (action) => {
  vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => (
    options?.method === 'PUT'
      ? new Response(JSON.stringify({ version: 2 }), { status: 200 })
      : new Response(JSON.stringify({ version: 1 }), { status: 200 })
  ));

  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'note.docx' });
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));

  vi.useFakeTimers();
  fireEvent.click(screen.getByRole('button', { name: action }));

  const acceptedIds = vi.mocked(acceptChangeById).mock.calls.map(([id]) => id);
  assert.ok(acceptedIds.includes(7));
  assert.equal(vi.mocked(extractTrackedChanges).mock.calls.length > 0, true);

  await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  const put = vi.mocked(authenticatedFetch).mock.calls.find(([, options]) => options?.method === 'PUT');
  assert.equal(put?.[1]?.method, 'PUT');
});

test('rejecting a tracked change applies the revision', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));

  render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'note.docx' });
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));

  fireEvent.click(screen.getByRole('button', { name: 'Refuser' }));

  const rejectedIds = vi.mocked(rejectChangeById).mock.calls.map(([id]) => id);
  assert.ok(rejectedIds.includes(7));
});

for (const action of ['Valider', 'Refuser']) {
  test(`${action} targets only the chosen revision when another mark is nearby`, async () => {
    vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ version: 1 }), { status: 200 }));
    const view = render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    await screen.findByRole('button', { name: 'sample.docx' });
    fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));
    const other = document.createElement('span');
    other.setAttribute('data-revision-id', '99');
    view.container.firstElementChild!.appendChild(other);
    fireEvent.click(screen.getByRole('button', { name: action }));
    const command = action === 'Valider' ? acceptChangeById : rejectChangeById;
    const ids = vi.mocked(command).mock.calls.map(([id]) => String(id));
    assert.ok(ids.includes('7'));
    assert.ok(!ids.includes('99'));
  });
}

test('a proposal card click centers the tracked change and Valider accepts it', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));

  fireEvent.click(screen.getByTitle('Voir la modification dans le document'));
  assert.deepEqual(scrollToChangeId.mock.calls.at(-1), [7]);

  fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
  assert.ok(vi.mocked(acceptChangeById).mock.calls.map(([id]) => id).includes(7));
});

test('l’onglet Révision affiche la date de chaque modification suivie', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));
  assert.ok(screen.getByText(formatDate('2026-01-15T10:00:00Z')));
});

test('une modification du pied de page avec le même numéro que le corps se refuse seule', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const footerState = EditorState.create({
    doc: schema.node('doc', null, [schema.node('paragraph', null, [schema.text('pied', [schema.marks.insertion.create({ revisionId: 7, author: 'Jean', date: '2026-01-15T10:00:00Z' })])])]),
    schema,
  });
  const footerView = { state: footerState, dispatch: vi.fn(), focus: vi.fn() };
  footerViews.set('rId9', footerView);
  const commandStates: EditorState[] = [];
  vi.mocked(rejectChangeById).mockImplementation(() => (state) => { commandStates.push(state); return true; });

  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));

  const footerCard = within(screen.getAllByRole('article', { name: 'Modification suivie' })[1]);
  assert.ok(footerCard.getByText('Ajouté « pied »'));
  fireEvent.click(footerCard.getByRole('button', { name: 'Refuser' }));
  assert.deepEqual(commandStates, [footerState]);

  fireEvent.click(within(screen.getAllByRole('article', { name: 'Modification suivie' })[1]).getByTitle('Voir la modification dans le document'));
  assert.equal(footerView.dispatch.mock.calls.length, 1);
  assert.equal(footerView.focus.mock.calls.length, 1);
  assert.equal(scrollToChangeId.mock.calls.length, 0);
});

test('closing before the debounce saves before closing the document', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const onClose = vi.fn();
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={onClose} />);
  const editor = await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Fermer' })); });
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 1);
  assert.equal(onClose.mock.calls.length, 1);
});

test('a reply typed in the panel is saved', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.click(screen.getByRole('button', { name: 'emit-comments' }));
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));
  vi.useFakeTimers();
  const reply = screen.getAllByRole('textbox', { name: 'Répondre au commentaire' })[0];
  fireEvent.change(reply, { target: { value: 'Accord.' } });
  fireEvent.keyDown(reply, { key: 'Enter' });
  assert.ok(screen.getByText('Accord.'));
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 1);
});

test('the panel opens on the stacked comment list and a click goes to the commented line', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  Element.prototype.scrollIntoView = vi.fn();
  fireEvent.click(await screen.findByRole('tab', { name: /Commentaires/ }));
  fireEvent.click(screen.getByRole('button', { name: 'emit-comments' }));
  const threads = screen.getAllByTitle('Voir dans le document');
  assert.equal(threads.length, 2);
  fireEvent.click(threads[1]);
  assert.deepEqual(scrollToCommentId.mock.calls.at(-1), [2]);
});

test('the panel button closes and reopens the panel, and the outline shows Eigenpal plan in the panel', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  const toggle = await screen.findByRole('button', { name: 'Volet' });
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  fireEvent.click(toggle);
  assert.equal(screen.queryByRole('complementary', { name: 'Volet Word' }), null);
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('tab', { name: 'Plan' }));
  assert.ok(screen.getByRole('tab', { name: 'Plan', selected: true }));
  assert.ok(screen.getByRole('navigation', { name: 'Plan Eigenpal' }));
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));
  assert.equal(screen.queryByRole('navigation', { name: 'Plan Eigenpal' }), null);
});

test('a narrow viewer opens with the panel closed so the page stays readable', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500);
  try {
    render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    const toggle = await screen.findByRole('button', { name: 'Volet' });
    await waitFor(() => assert.equal(toggle.getAttribute('aria-pressed'), 'false'));
  } finally {
    width.mockRestore();
  }
});

test('unmounting with a pending edit still saves its snapshot', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const view = render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  const editor = await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  await act(async () => { view.unmount(); });
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT').length, 1);
});

test('an external change keeps the local editor and prevents closing on conflict', async () => {
  vi.useFakeTimers();
  let version = 1;
  vi.mocked(api.readFileBlob).mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } as Response);
  vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => new Response(JSON.stringify({ version }), { status: options?.method === 'PUT' ? 409 : 200 }));
  const onClose = vi.fn();
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={onClose} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  const editor = screen.getByRole('button', { name: 'sample.docx' });
  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  version = 2;
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  assert.equal(vi.mocked(api.readFileBlob).mock.calls.length, 1);
  assert.match(screen.getByRole('alert').textContent ?? '', /modifié ailleurs/);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Fermer' })); });
  assert.equal(onClose.mock.calls.length, 0);
  const put = vi.mocked(authenticatedFetch).mock.calls.find(([, options]) => options?.method === 'PUT');
  const headers = put?.[1]?.headers;
  assert.ok(headers);
  assert.equal((headers as Record<string, string>)['If-Match'], '1');
});

test('saves are serialized and use the version from the preceding save', async () => {
  let finishFirst!: (response: Response) => void;
  const firstPut = new Promise<Response>((resolve) => { finishFirst = resolve; });
  let writes = 0;
  vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => {
    if (options?.method !== 'PUT') return new Response(JSON.stringify({ version: 1 }), { status: 200 });
    writes += 1;
    return writes === 1 ? firstPut : new Response(JSON.stringify({ version: 3 }), { status: 200 });
  });
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  const editor = await screen.findByRole('button', { name: 'sample.docx' });
  vi.useFakeTimers();
  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  fireEvent.click(editor);
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  assert.equal(writes, 1);
  await act(async () => { finishFirst(new Response(JSON.stringify({ version: 2 }), { status: 200 })); });
  assert.equal(writes, 2);
  const puts = vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT');
  const headers = puts[1][1]?.headers;
  assert.ok(headers);
  assert.equal((headers as Record<string, string>)['If-Match'], '2');
});

for (const resolution of ['Recharger la version du disque', 'Enregistrer ma version']) {
  test(`a Word conflict can be resolved with ${resolution}`, async () => {
    vi.mocked(api.readFileBlob).mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer } as Response);
    let reads = 0;
    vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => {
      if (options?.method !== 'PUT') return new Response(JSON.stringify({ version: ++reads === 1 ? 1 : 2 }), { status: 200 });
      const expected = (options.headers as Record<string, string>)['If-Match'];
      return new Response(JSON.stringify({ version: 3 }), { status: expected === '2' ? 200 : 409 });
    });
    const onClose = vi.fn();
    render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={onClose} />);
    const editor = await screen.findByRole('button', { name: 'sample.docx' });
    vi.useFakeTimers();
    fireEvent.pointerDown(editor);
    fireEvent.click(editor);
    await act(async () => { await vi.advanceTimersByTimeAsync(800); });
    assert.ok(screen.getByRole('alert'));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: resolution })); });
    assert.equal(screen.queryByRole('alert'), null);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Fermer' })); });
    assert.equal(onClose.mock.calls.length, 1);
  });
}

test('leaving the page warns only while Word has unsaved changes', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => new Response(JSON.stringify({ version: options?.method === 'PUT' ? 2 : 1 }), { status: 200 }));
  const view = render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  const editor = await screen.findByRole('button', { name: 'sample.docx' });
  const clean = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(clean);
  assert.equal(clean.defaultPrevented, false);
  vi.useFakeTimers();
  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  const dirty = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(dirty);
  assert.equal(dirty.defaultPrevented, true);
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  const saved = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(saved);
  assert.equal(saved.defaultPrevented, false);
  view.unmount();
  const closed = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(closed);
  assert.equal(closed.defaultPrevented, false);
});

test('une lecture tardive de l’ancien document est ignorée après le changement de fichier', async () => {
  let resolveOldBlob!: (response: Response) => void;
  let markOldReadStarted!: () => void;
  let markNewReadStarted!: () => void;
  const oldBlob = new Promise<Response>((resolve) => { resolveOldBlob = resolve; });
  const oldReadStarted = new Promise<void>((resolve) => { markOldReadStarted = resolve; });
  const newReadStarted = new Promise<void>((resolve) => { markNewReadStarted = resolve; });
  vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  vi.mocked(api.readFileBlob).mockImplementation(async (_projectId, filePath) => {
    if (filePath === 'ancien.docx') {
      markOldReadStarted();
      return oldBlob;
    }
    markNewReadStarted();
    return new Response(new Uint8Array([4, 5, 6]), { status: 200 });
  });

  const view = render(<DocxDocumentViewer file={{ name: 'ancien.docx', path: 'ancien.docx' }} projectId="projet-fictif" isSidebar onClose={() => undefined} />);
  await oldReadStarted;
  view.rerender(<DocxDocumentViewer file={{ name: 'nouveau.docx', path: 'nouveau.docx' }} projectId="projet-fictif" isSidebar onClose={() => undefined} />);
  await newReadStarted;
  resolveOldBlob(new Response(new Uint8Array([1, 2, 3]), { status: 200 }));
  await act(async () => { await oldBlob; await newReadStarted; await Promise.resolve(); });

  await screen.findByRole('button', { name: 'nouveau.docx' });
  assert.equal(screen.queryByRole('button', { name: 'ancien.docx' }), null);
  assert.equal(screen.queryByText('ancien.docx'), null);
});

test('une lecture DOCX lente ne lance pas de chargements concurrents à chaque cycle du poll', async () => {
  let version = 1;
  let resolveBlob!: (response: Response) => void;
  const pendingBlob = new Promise<Response>((resolve) => { resolveBlob = resolve; });
  vi.mocked(authenticatedFetch).mockImplementation(async () => new Response(JSON.stringify({ version }), { status: 200 }));
  vi.mocked(api.readFileBlob).mockImplementation(async () => pendingBlob);
  vi.useFakeTimers();

  render(<DocxDocumentViewer file={{ name: 'lent.docx', path: 'lent.docx' }} projectId="projet-fictif" isSidebar onClose={() => undefined} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
  assert.equal(vi.mocked(api.readFileBlob).mock.calls.length, 1);
  version = 2;
  await act(async () => { await vi.advanceTimersByTimeAsync(2100); });

  assert.equal(vi.mocked(api.readFileBlob).mock.calls.length, 1);
  resolveBlob(new Response(new Uint8Array([7, 8, 9]), { status: 200 }));
  await act(async () => { await pendingBlob; await Promise.resolve(); });
});

test('opens the complete Word viewer beside the source session and flushes an edit on closing the artifact', async () => {
  const path = 'rapport-fictif.docx';
  const project = '/dossier-fictif';
  const projectId = 'projet-fictif';
  const id = 'rapport-fictif';
  const title = 'Rapport fictif';
  const onClose = vi.fn();
  vi.mocked(artifactsApi.creator).mockResolvedValue({ sessionId: 'session-fictive' });
  vi.mocked(artifactsApi.detail).mockResolvedValue({
    id, url: `piecemaker://artifact/${id}`, title, format: 'docx', document_path: path,
    version: 1, versions: [], description: '', icon: null, pinned: false, updated_at: '', data_stamp: 0,
  });
  vi.mocked(authenticatedFetch).mockImplementation(async (url, options) => Response.json(
    options?.method === 'PUT' ? { version: 2 } : {
      version: 1,
      artifact: new URL(url, 'http://localhost').searchParams.get('includeArtifact') === 'true',
    },
  ));

  render(<ProjectArtifactDialog project={project} projectId={projectId} artifact={{ id, title }}
    associatedSessionId={null} onClose={onClose} />);
  const panel = screen.getByRole('dialog', { name: title });
  const viewer = within(panel);
  const editor = await viewer.findByRole('button', { name: path }, { timeout: 5000 });
  assert.ok(viewer.getByRole('button', { name: 'Volet' }));
  assert.equal(viewer.queryByRole('button', { name: 'Fermer' }), null);
  fireEvent.click(viewer.getByRole('tab', { name: /Commentaires/ }));
  assert.ok(viewer.getByRole('tab', { name: /Commentaires/, selected: true }));
  await within(viewer.getByRole('complementary', { name: 'Session de création' })).findByText('Session session-fictive');

  fireEvent.pointerDown(editor);
  fireEvent.click(editor);
  await act(async () => { fireEvent.click(viewer.getByRole('button', { name: 'Fermer l’artefact' })); });
  const writes = vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT');
  assert.equal(writes.length, 1);
  assert.equal(new URL(writes[0][0], 'http://localhost').searchParams.get('path'), path);
  assert.equal(onClose.mock.calls.length, 1);
});

test('sends the text selected in the document to the panel chat', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const picks: CustomEvent[] = [];
  const onPick = (event: Event) => { picks.push(event as CustomEvent); };
  window.addEventListener('piecemaker:chat-pick', onPick);
  try {
    render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    fireEvent.click(await screen.findByRole('tab', { name: /Commentaires/ }));
    fireEvent.click(screen.getByRole('tab', { name: 'Chat' }));
    selectedText.value = 'Jean Dupont cède ses parts à Société Exemple SAS.';
    fireEvent.mouseUp(screen.getByTestId('eigenpal-body-view'));
    fireEvent.mouseUp(screen.getByTestId('eigenpal-body-view'));
    assert.equal(picks.length, 1);
    assert.equal(picks[0].detail.note, 'Jean Dupont cède ses parts à Société Exemple SAS.');
    assert.equal(picks[0].detail.fichier, '/case/note.docx');
  } finally {
    selectedText.value = '';
    window.removeEventListener('piecemaker:chat-pick', onPick);
  }
});

test('the add-comment button opens a new comment in the panel, never the Word margin', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  selectedText.value = 'Jean Dupont cède ses parts.';
  try {
    render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    const add = await screen.findByRole('button', { name: 'add-comment' });
    fireEvent.pointerDown(add);
    fireEvent.mouseDown(add);
    assert.equal(screen.queryByRole('complementary', { name: 'Commentaires Word' }), null);
    assert.ok(screen.getByRole('tab', { name: /Commentaires/, selected: true }));
    assert.ok(screen.getByRole('textbox', { name: 'Nouveau commentaire' }));
    assert.ok(screen.getByText('Jean Dupont cède ses parts.'));
  } finally {
    selectedText.value = '';
  }
});

test('the add-comment button on an already commented passage opens that comment instead of replacing it', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  Element.prototype.scrollIntoView = vi.fn();
  selectedText.value = 'Jean Dupont cède ses parts.';
  selectedCommentId.value = 2;
  try {
    render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    fireEvent.click(await screen.findByRole('button', { name: 'emit-comments' }));
    fireEvent.mouseDown(screen.getByRole('button', { name: 'add-comment' }));
    assert.equal(screen.queryByRole('textbox', { name: 'Nouveau commentaire' }), null);
    assert.equal(screen.getAllByTitle('Voir dans le document').length, 2);
    assert.match(document.querySelector('[data-docx-comment="2"]')?.className ?? '', /border-primary/);
  } finally {
    selectedText.value = '';
    selectedCommentId.value = null;
  }
});

test('leaving the comments tab cancels the new comment draft', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  selectedText.value = 'Jean Dupont cède ses parts.';
  try {
    render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    fireEvent.mouseDown(await screen.findByRole('button', { name: 'add-comment' }));
    assert.ok(screen.getByRole('textbox', { name: 'Nouveau commentaire' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Plan' }));
    fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));
    assert.equal(screen.queryByRole('textbox', { name: 'Nouveau commentaire' }), null);
  } finally {
    selectedText.value = '';
  }
});

test('a new comment is still created when reloading the document removed its draft highlight', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  selectedText.value = 'Jean Dupont cède ses parts.';
  try {
    render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
    fireEvent.mouseDown(await screen.findByRole('button', { name: 'add-comment' }));
    const draft = screen.getByRole('textbox', { name: 'Nouveau commentaire' });
    fireEvent.change(draft, { target: { value: 'Second avis' } });
    fireEvent.keyDown(draft, { key: 'Enter' });
    assert.equal(screen.queryByRole('textbox', { name: 'Nouveau commentaire' }), null);
    assert.ok(screen.getByText('Second avis'));
  } finally {
    selectedText.value = '';
  }
});

test('a network failure while saving shows a pending message, then the retry clears it', async () => {
  let offline = true;
  vi.mocked(authenticatedFetch).mockImplementation(async (_url, options) => {
    if (options?.method === 'PUT' && offline) throw new TypeError('Load failed');
    return new Response(JSON.stringify({ version: 1 }), { status: 200 });
  });
  render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'sample.docx' });
  fireEvent.click(screen.getByRole('button', { name: 'emit-comments' }));
  fireEvent.click(screen.getByRole('tab', { name: /Commentaires/ }));
  vi.useFakeTimers();
  const reply = screen.getAllByRole('textbox', { name: 'Répondre au commentaire' })[0];
  fireEvent.change(reply, { target: { value: 'Accord.' } });
  fireEvent.keyDown(reply, { key: 'Enter' });
  await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  assert.ok(screen.getByText('Accord.'));
  assert.ok(screen.getByText('Enregistrement en attente. Nouvelle tentative automatique.'));
  assert.equal(screen.queryByText(/Load failed/), null);
  offline = false;
  await act(async () => { await vi.advanceTimersByTimeAsync(3500); });
  const puts = vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT');
  assert.equal(puts.length, 2);
  assert.ok(screen.getByText('Accord.'));
  assert.equal(screen.queryByText('Enregistrement en attente. Nouvelle tentative automatique.'), null);
});

test('un glisser dans une note sans sélection native commente le passage choisi dans cette note', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const view = render(<DocxDocumentViewer file={{ name: 'sample.docx', path: '/case/sample.docx' }} projectId="project-1" isSidebar onClose={() => undefined} />);
  await screen.findByRole('button', { name: 'sample.docx' });
  const area = document.createElement('div');
  area.className = 'layout-footnote-area';
  const content = document.createElement('div');
  content.className = 'layout-footnote-content';
  content.textContent = '1 Note fictive au texte choisi';
  area.appendChild(content);
  view.container.firstElementChild!.appendChild(area);
  const caret = vi.fn((x: number) => ({ offsetNode: content.firstChild, offset: x }));
  const rangeProto = Range.prototype as Range & { getBoundingClientRect?: () => DOMRect };
  const rectStubbed = !rangeProto.getBoundingClientRect;
  Object.defineProperty(document, 'caretPositionFromPoint', { configurable: true, value: caret });
  if (rectStubbed) rangeProto.getBoundingClientRect = () => new DOMRect(10, 20, 30, 10);
  try {
    fireEvent.mouseDown(content, { clientX: 2, clientY: 5 });
    fireEvent.mouseUp(content, { clientX: 6, clientY: 5 });
    assert.deepEqual(caret.mock.calls.map(([x]) => x), [2, 6]);
    assert.equal(window.getSelection()?.toString(), 'Note');

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Commenter' }));
    assert.ok(screen.getByText('Note'));
    assert.ok(screen.getByRole('textbox', { name: 'Nouveau commentaire' }));
    assert.ok(addMarkCalls.mock.calls.some(([from, to]) => from === 10 && to === 11));
  } finally {
    Reflect.deleteProperty(document, 'caretPositionFromPoint');
    if (rectStubbed) Reflect.deleteProperty(rangeProto, 'getBoundingClientRect');
    window.getSelection()?.removeAllRanges();
  }
});

test('requires an explicit choice before saving an original exhibit', async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async () => Response.json({ version: 1, original: true }));
  render(<DocxDocumentViewer file={{ name: 'exemple.docx', path: 'Pièces/exemple.docx' }} projectId="project-fictif" isSidebar onClose={() => undefined} />);
  const editor = await screen.findByRole('button', { name: 'exemple.docx' });
  vi.useFakeTimers();
  const edit = async () => {
    fireEvent.pointerDown(editor);
    fireEvent.click(editor);
    await act(async () => { await vi.advanceTimersByTimeAsync(800); });
  };
  await edit();
  assert.equal(docxSave.mock.calls.length, 0);
  fireEvent.click(screen.getByRole('button', { name: 'Modifier cette pièce originale' }));
  await edit();
  const writes = vi.mocked(authenticatedFetch).mock.calls.filter(([, options]) => options?.method === 'PUT');
  assert.equal(writes.length, 1);
  assert.equal(new Headers(writes[0][1]?.headers).get('X-PieceMaker-Edit-Original'), 'true');
});

test('affiche les outils Word dans la colonne IDE sans créer un autre chat', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const target = document.createElement('div');
  const web = { url: new URL('https://example.org/'), query: null, active: false, select: vi.fn(), open: vi.fn(), close: vi.fn() };
  const review = { active: false, select: vi.fn(), close: vi.fn(), tab: null };
  const viewer = (visible: boolean) => (
    <IdeContext.Provider value={{ visible, target, web, review, projectId: 'project-1', sessionId: 'session-1', setPath: vi.fn() }}>
      <DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={vi.fn()} />
    </IdeContext.Provider>
  );
  const view = render(viewer(true));
  const tools = within(target);
  assert.equal((await tools.findByRole('tab', { name: 'Chat' })).getAttribute('aria-selected'), 'true');
  const partiesTab = tools.getByRole('tab', { name: 'Parties' });
  assert.equal(partiesTab.textContent, '');
  assert.ok(partiesTab.querySelector('[data-plugin="piecemaker-dossier"]'));
  fireEvent.mouseEnter(partiesTab.parentElement!);
  assert.equal((await screen.findByText('Parties')).textContent, 'Parties');
  fireEvent.mouseLeave(partiesTab.parentElement!);
  const webTab = tools.getByRole('tab', { name: 'Web' });
  const order = tools.getAllByRole('tab');
  const chatIndex = order.indexOf(tools.getByRole('tab', { name: 'Chat' }));
  assert.equal(order.indexOf(webTab), chatIndex + 1);
  assert.equal(tools.queryByRole('tab', { name: 'Tabular Review' }), null);
  fireEvent.click(tools.getByRole('button', { name: 'Ajouter un onglet' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Tabular Review' }));
  assert.equal(review.select.mock.calls.length, 1);
  assert.ok(tools.getByRole('tab', { name: 'Tabular Review' }));
  fireEvent.click(tools.getByRole('button', { name: 'Fermer l’onglet Tabular Review' }));
  assert.equal(tools.queryByRole('tab', { name: 'Tabular Review' }), null);
  fireEvent.click(webTab);
  assert.deepEqual(web.select.mock.calls, [[true]]);
  assert.equal(tools.queryByText('nouveau chat'), null);
  assert.equal(screen.queryByRole('button', { name: 'Volet' }), null);
  fireEvent.click(tools.getByRole('tab', { name: /Commentaires/ }));
  assert.equal(tools.getByRole('tab', { name: /Commentaires/ }).getAttribute('aria-selected'), 'true');
  view.rerender(viewer(false));
  assert.equal(target.childElementCount, 0);
  view.rerender(viewer(true));
  assert.equal(tools.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected'), 'true');
});

test('chaque conversation de l’IDE conserve son propre onglet Word', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const target = document.createElement('div');
  const parallel = { target: document.createElement('div'), sessionId: null, instance: 'second' };
  const main = within(target);
  const other = within(parallel.target);
  const viewer = (visible: boolean) => <IdeContext.Provider value={{ visible: true, target: visible ? target : null, parallel, projectId: 'project-1', sessionId: 'session-1', setPath: vi.fn() }}>
    <DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={vi.fn()} />
  </IdeContext.Provider>;
  const view = render(viewer(true));
  fireEvent.click(await other.findByRole('tab', { name: /Commentaires/ }));
  assert.equal(main.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected'), 'true');
  assert.equal(other.getByRole('tab', { name: /Commentaires/ }).getAttribute('aria-selected'), 'true');
  view.rerender(viewer(false));
  assert.equal(target.childElementCount, 0);
  assert.equal(other.getByRole('tab', { name: /Commentaires/ }).getAttribute('aria-selected'), 'true');
  fireEvent.click(other.getByRole('tab', { name: 'Chat' }));
  assert.equal(other.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected'), 'true');
});

test('propose d’anonymiser la sélection Word depuis le volet Parties', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ version: 1 }), { status: 200 }));
  const add = vi.fn();
  window.addEventListener('piecemaker:identity-add', add);
  try {
    render(<DocxDocumentViewer file={{ name: 'note.docx', path: '/case/note.docx' }} projectId="project-1" isSidebar onClose={vi.fn()} />);
    const body = await screen.findByTestId('eigenpal-body-view');
    selectedText.value = 'Exemple';
    fireEvent.mouseUp(body, { clientX: 45, clientY: 72 });
    assert.ok(screen.getByRole('button', { name: 'Anonymiser' }));
    fireEvent.scroll(body);
    assert.equal(screen.queryByRole('button', { name: 'Anonymiser' }), null);
    const overlay = document.createElement('div');
    overlay.dataset.testid = 'selection-overlay';
    const rect = overlay.appendChild(document.createElement('div'));
    rect.getBoundingClientRect = () => new DOMRect(30, 70, 50, 12);
    body.appendChild(overlay);
    fireEvent.mouseUp(body);
    fireEvent.click(screen.getByRole('button', { name: 'Anonymiser' }));
    assert.equal(add.mock.calls[0][0].detail.text, 'Exemple');
    assert.equal(screen.getByRole('tab', { name: 'Parties' }).getAttribute('aria-selected'), 'true');
  } finally {
    selectedText.value = '';
    window.removeEventListener('piecemaker:identity-add', add);
  }
});
