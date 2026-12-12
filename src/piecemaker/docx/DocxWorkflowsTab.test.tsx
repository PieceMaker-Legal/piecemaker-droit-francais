import assert from 'node:assert/strict';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { DocxWorkflowsTab } from '@/piecemaker/docx/DocxWorkflowsTab';
import { authenticatedFetch } from '@/shared/api';

vi.mock('@/shared/api', () => ({ authenticatedFetch: vi.fn() }));

const workflow = { id: 'verifier-sources', nom: 'Vérifier les sources', commande: 'docx sources {document}', prompt: 'Vérifie {document}.' };

beforeEach(() => vi.clearAllMocks());

test('affiche le résultat coloré, centre le document au clic et confie le reste à l’IA', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, elements: [
      { statut: 'vert', titre: 'Note 1', explication: 'Pièce fictive : extrait retrouvé mot pour mot', cible: 'Jean Dupont a signé.' },
      { statut: 'rouge', titre: 'Note 2', explication: 'Aucune source liée à cette note.', cible: 'Le prix est dû.' },
    ] })));
  const onCible = vi.fn(() => true);
  const onDemanderIa = vi.fn();
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={onCible} onDemanderIa={onDemanderIa} />);

  fireEvent.click(await screen.findByText('Vérifier les sources'));
  fireEvent.click(await screen.findByText('Note 2'));
  assert.deepEqual(onCible.mock.calls, [['Le prix est dû.']]);

  fireEvent.click(screen.getByText('Faire expliquer et corriger par l’IA'));
  const prompt = onDemanderIa.mock.calls[0][0];
  assert.match(prompt, /^Vérifie acte\.docx\./);
  assert.match(prompt, /- Note 2 \(rouge\) : Aucune source liée/);
  assert.doesNotMatch(prompt, /Note 1/);
});

test('bascule vers l’IA quand la commande échoue', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: false, erreur: 'Document Word illisible.' })));
  const onDemanderIa = vi.fn();
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={vi.fn(() => true)} onDemanderIa={onDemanderIa} />);

  fireEvent.click(await screen.findByText('Vérifier les sources'));
  await waitFor(() => assert.equal(onDemanderIa.mock.calls.length, 1));
  assert.match(onDemanderIa.mock.calls[0][0], /`pm docx sources acte\.docx` a échoué :\nDocument Word illisible\./);
});

test('affiche le motif renvoyé par le serveur quand la requête est refusée en JSON', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Session expirée.' }), { status: 401 }));
  const onDemanderIa = vi.fn();
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={vi.fn(() => true)} onDemanderIa={onDemanderIa} />);

  fireEvent.click(await screen.findByText('Vérifier les sources'));
  await waitFor(() => assert.equal(onDemanderIa.mock.calls.length, 1));
  assert.match(onDemanderIa.mock.calls[0][0], /a échoué :\nSession expirée\./);
  assert.equal(screen.queryByText('Exécution…'), null);
});

test('affiche le statut HTTP quand l’erreur du serveur n’est pas du JSON', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })))
    .mockResolvedValueOnce(new Response('<html>Erreur interne</html>', { status: 500 }));
  const onDemanderIa = vi.fn();
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={vi.fn(() => true)} onDemanderIa={onDemanderIa} />);

  fireEvent.click(await screen.findByText('Vérifier les sources'));
  await waitFor(() => assert.equal(onDemanderIa.mock.calls.length, 1));
  assert.match(onDemanderIa.mock.calls[0][0], /a échoué :\nHTTP 500/);
  assert.equal(screen.queryByText('Exécution…'), null);
});

test('signale un passage introuvable et une liste personnelle illisible', async () => {
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow], erreur: 'workflows.json est illisible.' })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true, elements: [{ statut: 'rouge', titre: 'Note 1', explication: 'x', cible: 'Phrase disparue.' }] })));
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={vi.fn(() => false)} onDemanderIa={vi.fn()} />);

  await screen.findByText('workflows.json est illisible.');
  fireEvent.click(screen.getByText('Vérifier les sources'));
  fireEvent.click(await screen.findByText('Note 1'));
  await screen.findByText('Passage introuvable dans le document : relancez le workflow.');
});

test('confie la création d’un workflow à l’IA avec le skill workflows', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValueOnce(new Response(JSON.stringify({ workflows: [workflow] })));
  const onDemanderIa = vi.fn();
  render(<DocxWorkflowsTab projectId="projet-fictif" path="acte.docx" onCible={vi.fn(() => true)} onDemanderIa={onDemanderIa} />);

  fireEvent.click(await screen.findByText('Créer un workflow avec l’IA'));
  assert.match(onDemanderIa.mock.calls[0][0], /skill workflows.*acte\.docx/);
});
