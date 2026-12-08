import assert from 'node:assert/strict';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import { forkSideConversation } from '@/piecemaker/chat/sideConversation';
import { DocxChatTab } from '@/piecemaker/docx/DocxChatTab';
import { startChatPickComposer } from '@/modules/piecemaker-chat-picks/chatPickComposer';

vi.mock('@/piecemaker/chat/useDocxCommentQuestions', () => ({ askOpenChat: vi.fn() }));
vi.mock('@/piecemaker/chat/sideConversation', () => ({ forkSideConversation: vi.fn(async () => 'session-volet') }));
const etat = vi.hoisted(() => ({ sessionDossier: 'session-dossier' as string | null, nouveauChat: vi.fn() }));

vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({ SessionTab: ({ id }: { id: string }) => <p>session {id}</p> }));
vi.mock('@/modules/chat', () => ({
  ChatInterface: (props: { onNavigateToSession: (id: string) => void }) => {
    etat.nouveauChat(props);
    return <form data-slot="prompt-input"><label>nouveau chat<textarea data-slot="prompt-input-textarea" /></label></form>;
  },
}));
vi.mock('@/shared/context/WebSocketContext', () => ({ useWebSocket: () => ({ ws: null, sendMessage: vi.fn() }) }));
vi.mock('@/shared/context/UiPreferencesContext', () => ({ useUiPreferences: () => ({}) }));
vi.mock('@/modules/project-workspace/context/ProjectsStateContext', () => ({
  useOptionalProjectMainState: () => ({ selectedSession: etat.sessionDossier ? { id: etat.sessionDossier, __projectId: 'projet-fictif' } : null }),
  useProjectMainState: () => ({ selectedProject: { projectId: 'projet-fictif' }, openSettings: vi.fn() }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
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
  assert.deepEqual(vi.mocked(askOpenChat).mock.calls.at(-1), ['projet-fictif', 'session-volet', 'Vérifie acte.docx.']);
});

test('joint le document au message du volet une seule fois et seulement dans ce volet', () => {
  etat.sessionDossier = null;
  const path = 'projets/Acte fictif.docx';
  render(<>
    <form data-slot="prompt-input"><textarea aria-label="chat principal" data-slot="prompt-input-textarea" /></form>
    <DocxChatTab projectId="projet-fictif" path={path} />
  </>);
  const stop = startChatPickComposer();
  const submit = (label: string, message: string) => {
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: label });
    field.value = message;
    let sent = '';
    field.form!.addEventListener('submit', event => {
      event.preventDefault();
      sent = field.value;
    }, { once: true });
    fireEvent.submit(field.form!);
    return sent;
  };
  try {
    assert.equal(submit('nouveau chat', 'Relis les notes.'), `Relis les notes.\n\nDocument Word ouvert : ${JSON.stringify(path)}`);
    assert.equal(submit('nouveau chat', '  '), '  ');
    const passage = { titre: 'Introduction', nature: 'Passage', fichier: path, note: 'Texte fictif.' };
    window.dispatchEvent(new CustomEvent('piecemaker:chat-pick', { detail: passage }));
    assert.equal(submit('chat principal', 'Bonjour'), 'Bonjour');
    assert.equal(submit('nouveau chat', '/clear'), '/clear');
    assert.equal(submit('nouveau chat', 'Relis ce passage.'), `Relis ce passage.\n\n[Passage « Introduction »](${path}) — Texte fictif.`);
  } finally { stop(); }
});
