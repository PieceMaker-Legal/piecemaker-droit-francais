import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SpreadsheetNoteSource } from '@/piecemaker/citations/SpreadsheetNoteSource';

import type { SpreadsheetNoteSourceResult } from '../../../shared/piecemaker/docx-spreadsheet-source';

const result: SpreadsheetNoteSourceResult = {
  status: 'verified', reference: 'tableau-fictif.xlsx', fingerprint: 'a'.repeat(64), sheet: 'Alpha', range: 'A1:B1',
  cells: [{ address: 'A1', value: 'texte fictif', formula: false }, { address: 'B1', value: '42', formula: true }],
};

describe('SpreadsheetNoteSource', () => {
  it('shows the selected range and cached formula value in a read-only table', () => {
    const onClose = vi.fn();
    render(<SpreadsheetNoteSource result={result} onClose={onClose} />);

    expect(screen.getByText('Feuille Alpha · A1:B1')).not.toBeNull();
    expect(screen.getByRole('cell', { name: 'texte fictif' })).not.toBeNull();
    expect(screen.getByRole('cell', { name: '42 · formule enregistrée' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fermer le classeur' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('reports an old source version explicitly', () => {
    render(<SpreadsheetNoteSource result={{ ...result, status: 'stale' }} onClose={vi.fn()} />);

    expect(screen.getByRole('status').textContent).toBe('La version du classeur a changé.');
  });
});
