import assert from 'node:assert/strict';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import { DocxWorkflowsTab } from '@/piecemaker/docx/DocxWorkflowsTab';
import { authenticatedFetch } from '@/shared/api';

vi.mock('@/shared/api', () => ({ authenticatedFetch: vi.fn() }));
vi.mock('@/piecemaker/chat/useDocxCommentQuestions', () => ({ askOpenChat: vi.fn(() => true) }));
vi.mock('@/modules/project-workspace/context/ProjectsStateContext', () => ({ useOptionalProjectMainState: () => null }));

const workflow = { id: 'verifier-sources', nom: 'Vérifier les sources', commande: 'docx sources {document}', prompt: 'Vérifie {document}.' };

beforeEach(() => vi.clearAllMocks());

test('affiche le résultat coloré, centre le document au clic et confie le reste à l’IA', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, elements: [
      { statut: 'vert', titre: 'Note 1', explication: 'Pièce fictive : extrait retrouvé mot pour mot', cible: 'Jean Dupont a signé.' },
      { statut: 'rouge', titre: 'Note 2', explication: 'Aucune source liée à cette note.', cible: 'Le prix est dû.' },
    ] })));
  const onCible = vi.fn();
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={onCible} />);

  fireEvent.click(await screen.findByText('Vérifier les sources'));
  fireEvent.click(await screen.findByText('Note 2'));
  assert.deepEqual(onCible.mock.calls, [['Le prix est dû.']]);

  fireEvent.click(screen.getByText('Faire expliquer et corriger par l’IA'));
  const prompt = vi.mocked(askOpenChat).mock.calls[0][2];
  assert.match(prompt, /^Vérifie acte\.docx\./);
  assert.match(prompt, /- Note 2 \(rouge\) : Aucune source liée/);
  assert.doesNotMatch(prompt, /Note 1/);
});

test('bascule vers l’IA quand la commande échoue', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, erreur: 'Document Word illisible.' })));
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={vi.fn()} />);

  fireEvent.click(await screen.findByText('Vérifier les sources'));
  await screen.findByText('Demande envoyée au chat.');
  assert.match(vi.mocked(askOpenChat).mock.calls[0][2], /a échoué :\nDocument Word illisible\./);
});
