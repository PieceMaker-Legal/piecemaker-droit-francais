import assert from 'node:assert/strict';

import { render, waitFor } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import { forkSideConversation } from '@/piecemaker/chat/sideConversation';
import { DocxChatTab } from '@/piecemaker/docx/DocxChatTab';

vi.mock('@/piecemaker/chat/useDocxCommentQuestions', () => ({ askOpenChat: vi.fn() }));
vi.mock('@/piecemaker/chat/sideConversation', () => ({ forkSideConversation: vi.fn(async () => 'session-volet') }));
vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({ SessionTab: () => null }));
vi.mock('@/modules/project-workspace/context/ProjectsStateContext', () => ({
  useOptionalProjectMainState: () => ({ selectedSession: { id: 'session-dossier', __projectId: 'projet-fictif' } }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

test('démarre la conversation du volet puis y envoie la demande dès qu’elle l’accepte', async () => {
  vi.mocked(askOpenChat).mockReturnValueOnce(false).mockReturnValue(true);
  const onDemandeEnvoyee = vi.fn();
  render(<DocxChatTab projectId="projet-fictif" path="acte.docx" demande="Vérifie acte.docx." onDemandeEnvoyee={onDemandeEnvoyee} />);

  await waitFor(() => assert.equal(onDemandeEnvoyee.mock.calls.length, 1));
  assert.deepEqual(vi.mocked(forkSideConversation).mock.calls, [['session-dossier']]);
  assert.deepEqual(vi.mocked(askOpenChat).mock.calls.at(-1), ['projet-fictif', 'session-volet', 'Vérifie acte.docx.']);
});
