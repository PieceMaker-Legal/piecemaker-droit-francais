import assert from 'node:assert/strict';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';

import { authenticatedFetch } from '@/shared/api';
import { DocxSourcesPanel } from '@/piecemaker/docx/DocxSourcesPanel';

vi.mock('@/shared/api', () => ({ authenticatedFetch: vi.fn() }));

beforeEach(() => vi.resetAllMocks());

function citation(sources: Array<{ id: string; kind: 'text' | 'xlsx'; reference: string; title: string; fingerprint: string; provenance: string; completeness: 'complete'; documentPath: string; quotes: Array<{ quote: string; start: number; end: number; sheet?: string; cell?: string }> }>) {
  return { status: 'verified', note: { part: 'body', type: 'footnote', id: 7, fingerprint: 'b'.repeat(64) }, sources };
}

test('loads only the requested source and shows its verified passage', async () => {
  const source = { id: 'source-fictive-1', kind: 'text' as const, reference: 'piece-fictive.txt', title: 'Pièce fictive', fingerprint: 'a'.repeat(64), provenance: 'Pièce conservée', completeness: 'complete' as const, documentPath: 'piece-fictive.txt', quotes: [{ quote: 'passage fictif', start: 5, end: 19 }] };
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify(citation([source])), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ kind: 'piece', result: { status: 'verified', source, excerpt: 'Un passage fictif.', locations: [{ start: 5, end: 19, paragraph: 1 }] } }), { status: 200 }));

  render(<DocxSourcesPanel projectId="project-fictif" path="document-fictif.docx" note={{ type: 'footnote', id: 7 }} onClose={vi.fn()} />);

  await screen.findByLabelText('Passage vérifié');
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.length, 2);
  assert.equal(new URL(vi.mocked(authenticatedFetch).mock.calls[0][0] as string, 'http://localhost').searchParams.has('sourceId'), false);
  assert.equal(new URL(vi.mocked(authenticatedFetch).mock.calls[1][0] as string, 'http://localhost').searchParams.get('sourceId'), source.id);
});

test('waits for a source choice when a note has several sources', async () => {
  const sources = [
    { id: 'source-fictive-1', kind: 'text' as const, reference: 'piece-a.txt', title: 'Pièce A', fingerprint: 'a'.repeat(64), provenance: 'Pièce conservée', completeness: 'complete' as const, documentPath: 'piece-a.txt', quotes: [{ quote: 'texte A', start: 0, end: 7 }] },
    { id: 'source-fictive-2', kind: 'xlsx' as const, reference: 'tableau-fictif.xlsx', title: 'Classeur', fingerprint: 'c'.repeat(64), provenance: 'Classeur conservé', completeness: 'complete' as const, documentPath: 'tableau-fictif.xlsx', quotes: [{ quote: '42', start: 0, end: 2, sheet: 'Alpha', cell: 'B2' }] },
  ];
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify(citation(sources)), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ kind: 'spreadsheet', result: { status: 'verified', reference: 'tableau-fictif.xlsx', fingerprint: 'c'.repeat(64), sheet: 'Alpha', range: 'B2', cells: [{ address: 'B2', value: '42', formula: false }] } }), { status: 200 }));

  render(<DocxSourcesPanel projectId="project-fictif" path="document-fictif.docx" note={{ type: 'footnote', id: 7 }} onClose={vi.fn()} />);

  await screen.findByText('Choisissez la source à consulter.');
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.length, 1);
  fireEvent.change(screen.getByRole('combobox', { name: 'Source citée' }), { target: { value: 'source-fictive-2' } });
  await waitFor(() => assert.equal(vi.mocked(authenticatedFetch).mock.calls.length, 2));
  assert.equal(new URL(vi.mocked(authenticatedFetch).mock.calls[1][0] as string, 'http://localhost').searchParams.get('sourceId'), 'source-fictive-2');
  await screen.findByRole('cell', { name: '42' });
});

test('keeps an ordinary note without opening a source reader', async () => {
  vi.mocked(authenticatedFetch).mockResolvedValue(new Response(JSON.stringify({ status: 'ordinary', sources: [] }), { status: 200 }));

  render(<DocxSourcesPanel projectId="project-fictif" path="document-fictif.docx" note={{ type: 'footnote', id: 7 }} onClose={vi.fn()} />);

  await screen.findByText('Aucune source associée à cette note.');
  assert.equal(vi.mocked(authenticatedFetch).mock.calls.length, 1);
});

test('opens a note from the document overview and returns to the list', async () => {
  const source = { id: 'source-fictive-1', kind: 'text' as const, reference: 'piece-fictive.txt', title: 'Pièce fictive', fingerprint: 'a'.repeat(64), provenance: 'Pièce conservée', completeness: 'complete' as const, documentPath: 'piece-fictive.txt', quotes: [{ quote: 'passage fictif', start: 5, end: 19 }] };
  const onSelectNote = vi.fn();
  vi.mocked(authenticatedFetch)
    .mockResolvedValueOnce(new Response(JSON.stringify({ notes: [{ type: 'footnote', id: 7, number: 1, excerpt: 'Phrase fictive.', status: 'vert', sources: [source] }] }), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(citation([source])), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ kind: 'piece', result: { status: 'verified', source, excerpt: 'Un passage fictif.', locations: [{ start: 5, end: 19, paragraph: 1 }] } }), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify({ notes: [{ type: 'footnote', id: 7, number: 1, excerpt: 'Phrase fictive.', status: 'vert', sources: [source] }] }), { status: 200 }));

  render(<DocxSourcesPanel projectId="project-fictif" path="document-fictif.docx" onSelectNote={onSelectNote} onClose={vi.fn()} />);

  fireEvent.click(await screen.findByRole('button', { name: /Note 1/ }));
  await screen.findByLabelText('Passage vérifié');
  assert.deepEqual(onSelectNote.mock.calls[0], ['footnote', 7, 'Phrase fictive.']);
  fireEvent.click(screen.getByRole('button', { name: 'Retour à la liste' }));
  await screen.findByRole('heading', { name: 'Sources des notes' });
});
