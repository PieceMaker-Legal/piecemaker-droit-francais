import assert from 'node:assert/strict';

import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import { forkSideConversation } from '@/piecemaker/chat/sideConversation';
import { DocxChatTab } from '@/piecemaker/docx/DocxChatTab';

vi.mock('@/piecemaker/chat/useDocxCommentQuestions', () => ({ askOpenChat: vi.fn() }));
vi.mock('@/piecemaker/chat/sideConversation', () => ({ forkSideConversation: vi.fn(async () => 'session-volet') }));
const etat = vi.hoisted(() => ({ sessionDossier: 'session-dossier' as string | null, nouveauChat: vi.fn() }));

vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({ SessionTab: ({ id }: { id: string }) => <p>session {id}</p> }));
vi.mock('@/modules/chat', () => ({
  ChatInterface: (props: { onNavigateToSession: (id: string) => void }) => {
    etat.nouveauChat(props);
    return <p>nouveau chat</p>;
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
