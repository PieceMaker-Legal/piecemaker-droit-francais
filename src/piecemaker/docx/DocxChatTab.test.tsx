import assert from 'node:assert/strict';

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { askOpenChat, useDocxCommentQuestions } from '@/piecemaker/chat/useDocxCommentQuestions';
import { forkSideConversation } from '@/piecemaker/chat/sideConversation';
import { DocxChatTab } from '@/piecemaker/docx/DocxChatTab';
import { startChatPickComposer } from '@/modules/piecemaker-chat-picks/chatPickComposer';

vi.mock('@/piecemaker/chat/useDocxCommentQuestions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/piecemaker/chat/useDocxCommentQuestions')>();
  return { ...actual, askOpenChat: vi.fn(actual.askOpenChat) };
});
vi.mock('@/piecemaker/chat/sideConversation', () => ({ forkSideConversation: vi.fn(async () => 'session-volet') }));
const etat = vi.hoisted(() => ({ sessionDossier: 'session-dossier' as string | null, nouveauChat: vi.fn() }));
const envois = vi.hoisted(() => [] as { label: string; content?: string }[]);

function ChatForm({ name }: { name: string }) {
  return <form data-slot="prompt-input"><label>{name}<textarea data-slot="prompt-input-textarea" /></label></form>;
}

vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({ SessionTab: ({ id }: { id: string }) => <ChatForm name={`session ${id}`} /> }));
vi.mock('@/modules/chat', () => ({
  ChatInterface: (props: { onNavigateToSession: (id: string) => void }) => {
    etat.nouveauChat(props);
    useDocxCommentQuestions({ sessionId: null, input: '', setInput: () => undefined, queuedDraft: null, handleSubmit: async (_event, draft) => { envois.push({ label: 'volet', content: draft?.content }); } });
    return <ChatForm name="nouveau chat" />;
  },
}));
vi.mock('@/shared/context/SessionProtectionContext', () => ({ useProcessingSessions: () => new Map() }));
vi.mock('@/shared/context/WebSocketContext', () => ({ useWebSocket: () => ({ ws: null, sendMessage: vi.fn() }) }));
function submit(label: string, message: string) {
  const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: label });
  field.value = message;
  let content = '';
  field.form!.addEventListener('submit', event => {
    event.preventDefault();
    content = field.value;
    field.value = '';
  }, { once: true });
  fireEvent.submit(field.form!);
  return content;
}

vi.mock('@/shared/context/UiPreferencesContext', () => ({ useUiPreferences: () => ({}) }));
vi.mock('@/modules/project-workspace/context/ProjectsStateContext', () => ({
  useOptionalProjectMainState: () => ({
    selectedProject: { projectId: 'projet-fictif' },
    selectedSession: etat.sessionDossier ? { id: etat.sessionDossier, __projectId: 'projet-fictif' } : null,
  }),
  useProjectMainState: () => ({ selectedProject: { projectId: 'projet-fictif' }, openSettings: vi.fn() }),
}));

function ChatPrincipal() {
  useDocxCommentQuestions({ sessionId: null, input: '', setInput: () => undefined, queuedDraft: null, handleSubmit: async (_event, draft) => { envois.push({ label: 'principal', content: draft?.content }); } });
  return <p>chat principal</p>;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(askOpenChat).mockReset();
  window.localStorage.clear();
  envois.length = 0;
  etat.sessionDossier = 'session-dossier';
});

test('lance une conversation directement dans l’onglet quand le dossier n’en a pas encore', async () => {
  etat.sessionDossier = null;
  render(<DocxChatTab projectId="projet-fictif" path="acte.docx" />);
  await screen.findByText('nouveau chat');
  assert.equal(screen.queryByText(/Ouvrez d’abord une conversation/), null);
  etat.nouveauChat.mock.lastCall?.[0].onNavigateToSession('session-neuve');
  await screen.findByText('session session-neuve');
  assert.equal(window.localStorage.getItem('piecemaker:docx-chat:projet-fictif:acte.docx'), 'session-neuve');
});

test('démarre la conversation du volet puis y envoie la demande dès qu’elle l’accepte', async () => {
  vi.mocked(askOpenChat).mockReturnValueOnce(false).mockReturnValue(true);
  const onDemandeEnvoyee = vi.fn();
  render(<DocxChatTab projectId="projet-fictif" path="acte.docx" demande="Vérifie acte.docx." onDemandeEnvoyee={onDemandeEnvoyee} />);

  await waitFor(() => assert.equal(onDemandeEnvoyee.mock.calls.length, 1));
  assert.deepEqual(vi.mocked(forkSideConversation).mock.calls, [['session-dossier']]);
  const appel = vi.mocked(askOpenChat).mock.calls.at(-1) as unknown[];
  assert.deepEqual(appel.slice(0, 3), ['projet-fictif', 'session-volet', 'Vérifie acte.docx.']);
  assert.ok(appel[3]);
});

test('deux chats vierges du même projet : seul le chat du volet reçoit la demande, une fois', async () => {
  etat.sessionDossier = null;
  const onDemandeEnvoyee = vi.fn();
  render(
    <>
      <ChatPrincipal />
      <DocxChatTab projectId="projet-fictif" path="acte.docx" demande="Vérifie acte.docx." onDemandeEnvoyee={onDemandeEnvoyee} />
    </>,
  );
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 650)); });
  assert.deepEqual(envois, [{ label: 'volet', content: 'Vérifie acte.docx.' }]);
  assert.equal(onDemandeEnvoyee.mock.calls.length, 1);
});

test('cite le document au premier envoi réussi, puis suit la session sans le répéter', async () => {
  etat.sessionDossier = null;
  const path = 'projets/Acte fictif.docx';
  render(<>
    <ChatForm name="chat principal" />
    <DocxChatTab projectId="projet-fictif" path={path} />
  </>);
  const stop = startChatPickComposer();
  try {
    assert.equal(submit('chat principal', 'Bonjour'), 'Bonjour');
    assert.equal(submit('nouveau chat', '  '), '  ');
    assert.equal(submit('chat principal', '/clear'), '/clear');
    assert.equal(submit('nouveau chat', '/clear argument'), '/clear argument');
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'nouveau chat' }), { key: 'Enter' });
    assert.equal(submit('nouveau chat', 'Relis.'), `Relis.\n\nDocument Word ouvert : ${JSON.stringify(path)}`);
    etat.nouveauChat.mock.lastCall?.[0].onNavigateToSession('session-neuve');
    await screen.findByText('session session-neuve');
    assert.equal(submit('session session-neuve', 'Continue.'), 'Continue.');
    assert.equal(submit('chat principal', 'Suite'), 'Suite');
  } finally { stop(); }
});

test('cite le chemin au premier des deux envois après Démarrer la conversation', async () => {
  render(<DocxChatTab projectId="projet-fictif" path="acte.docx" />);
  const stop = startChatPickComposer();
  try {
    fireEvent.click(screen.getByText('Démarrer la conversation'));
    await screen.findByText('session session-volet');
    assert.equal(submit('session session-volet', 'Relis.'), 'Relis.\n\nDocument Word ouvert : "acte.docx"');
    assert.equal(submit('session session-volet', 'Suite.'), 'Suite.');
  } finally { stop(); }
});

test('reprend sans citation et laisse une pastille citer le document après une nouvelle bifurcation', async () => {
  const path = 'acte.docx';
  window.localStorage.setItem('piecemaker:docx-chat:projet-fictif:acte.docx', 'memorisee');
  const { rerender } = render(<DocxChatTab projectId="projet-fictif" path={path} />);
  const stop = startChatPickComposer();
  try {
    assert.equal(submit('session memorisee', 'Relis.'), 'Relis.');
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'session memorisee' });
    field.value = ' /new ';
    const menu = vi.fn();
    field.addEventListener('keydown', menu);
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    assert.equal(field.value, ' /new ');
    assert.equal(vi.mocked(forkSideConversation).mock.calls.length, 0);
    fireEvent.keyDown(field, { key: 'Enter' });
    assert.equal(menu.mock.calls.length, 2);
    assert.equal(field.value, '');
    assert.deepEqual(vi.mocked(forkSideConversation).mock.calls, [['session-dossier']]);
    await screen.findByText('session session-volet');
    assert.equal(submit('session session-volet', 'Relis.'), `Relis.\n\nDocument Word ouvert : ${JSON.stringify(path)}`);
    assert.equal(submit('session session-volet', 'Encore.'), 'Encore.');
    etat.sessionDossier = null;
    rerender(<DocxChatTab projectId="projet-fictif" path={path} />);
    assert.equal(submit('session session-volet', '/clear'), '');
    await screen.findByText('nouveau chat');
    window.dispatchEvent(new CustomEvent('piecemaker:chat-pick', { detail: { titre: 'Premier extrait', nature: 'Passage', fichier: path } }));
    window.dispatchEvent(new CustomEvent('piecemaker:catala-card-pick', { detail: { titre: 'Calcul' } }));
    window.dispatchEvent(new CustomEvent('piecemaker:chat-pick', { detail: { titre: 'Introduction', nature: 'Passage', fichier: path } }));
    assert.equal(submit('nouveau chat', 'Relis.'), `Relis.\n\nCarte « Calcul »\n[Passage « Introduction »](${path})`);
    assert.equal(submit('nouveau chat', 'Continue.'), 'Continue.');
  } finally { stop(); }
});
