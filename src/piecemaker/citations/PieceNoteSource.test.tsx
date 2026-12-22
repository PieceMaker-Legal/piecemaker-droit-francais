import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { resolvePieceRef } from '@/piecemaker/chat/fileRef';
import { PieceNoteSource } from '@/piecemaker/citations/PieceNoteSource';

import type { PieceNoteSourceResult } from '../../../shared/piecemaker/docx-note-source';

vi.mock('@/piecemaker/chat/fileRef', () => ({ resolvePieceRef: vi.fn() }));
vi.mock('@/piecemaker/citations/PdfPassageViewer', () => ({
  PdfPassageViewer: ({ file, passage, onUnavailable }: { file: { path: string }; passage: { quote: string }; onUnavailable?: () => void }) =>
    <button onClick={onUnavailable}>{file.path} — {passage.quote}</button>,
}));

const result: PieceNoteSourceResult = {
  status: 'verified',
  source: {
    id: 'source-fictif', kind: 'docx', reference: 'piece-fictive.docx', fingerprint: 'a'.repeat(64),
    provenance: 'Pièce fictive', completeness: 'complete', documentPath: 'piece-fictive.docx',
    quotes: [{ quote: 'passage fictif', start: 5, end: 19, cell: '0:0' }],
  },
  excerpt: 'Une passage fictif dans une cellule.',
  locations: [{ start: 5, end: 19, cell: '0:0' }],
};

describe('PieceNoteSource', () => {
  it('shows a verified read-only passage and closes the reader', () => {
    const onClose = vi.fn();
    render(<PieceNoteSource projectId="project-fictif" result={result} onClose={onClose} />);

    expect(screen.getByText('Cellule 0:0')).not.toBeNull();
    expect(screen.getByText('passage fictif')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la pièce' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps an ambiguous passage closed to automatic navigation', () => {
    render(<PieceNoteSource projectId="project-fictif" result={{ ...result, status: 'ambiguous' }} onClose={vi.fn()} />);

    expect(screen.getByRole('status').textContent).toContain('Plusieurs passages correspondent.');
    expect(screen.queryByLabelText('Passage vérifié')).toBeNull();
  });
});

const converted: PieceNoteSourceResult = {
  ...result,
  source: { ...result.source, kind: 'text', reference: 'Fichiers convertis PieceMaker/exemple.md', documentPath: 'Fichiers convertis PieceMaker/exemple.md' },
};

it('ouvre le PDF original de la conversion et conserve le texte vérifié si la citation est introuvable', async () => {
  vi.mocked(resolvePieceRef).mockResolvedValueOnce('/dossier/exemple.PDF');
  render(<PieceNoteSource projectId="projet" result={converted} onClose={vi.fn()} />);
  const pdf = await screen.findByText('/dossier/exemple.PDF — passage fictif');
  expect(resolvePieceRef).toHaveBeenCalledWith(converted.source.reference, 'projet');
  expect(screen.queryByLabelText('Passage vérifié')).toBeNull();
  fireEvent.click(pdf);
  expect(screen.getByText('passage fictif').tagName).toBe('MARK');
});

it('garde le Markdown si aucun original PDF unique n’est disponible', async () => {
  vi.mocked(resolvePieceRef).mockResolvedValueOnce('/dossier/exemple.md');
  render(<PieceNoteSource projectId="projet" result={converted} onClose={vi.fn()} />);
  expect((await screen.findByLabelText('Passage vérifié')).textContent).toContain('passage fictif');
});
