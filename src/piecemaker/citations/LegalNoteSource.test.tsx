import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LegalNoteSource } from '@/piecemaker/citations/LegalNoteSource';

import type { LegalNoteSourceResult } from '../../../shared/piecemaker/docx-legal-source';

const result: LegalNoteSourceResult = {
  status: 'partial',
  quotePresence: 'found', scopeAssessment: 'not-assessed', validityAtRequestedDate: 'in-force',
  source: {
    id: 'source-fictif', kind: 'article', reference: 'LEGIARTI000000000001', title: 'Article fictif',
    fingerprint: 'a'.repeat(64), provenance: 'Copie officielle fictive', completeness: 'partial',
    validFrom: '2024-01-01', requestedDate: '2024-05-01', officialUrl: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000000000001/',
    missingAnnexes: ['annexe-fictive'], quotes: [{ quote: 'passage fictif', start: 5, end: 19 }],
  },
  text: 'Texte : passage fictif.',
  matches: [{ quote: 'passage fictif', start: 8, end: 22 }],
};

describe('LegalNoteSource', () => {
  it('shows the dated copy, exact passage, missing annex, official link, and close action', () => {
    const onClose = vi.fn();
    render(<LegalNoteSource result={result} onClose={onClose} />);

    expect(screen.getByText('Version en vigueur à la date recherchée.')).not.toBeNull();
    expect(screen.getByText('Article fictif')).not.toBeNull();
    expect(screen.getByText('Réponse partielle.')).not.toBeNull();
    expect(screen.getByRole('note').textContent).toBe('Annexe absente : annexe-fictive');
    expect(screen.getByLabelText('Ouvrir la source officielle').getAttribute('href')).toContain('LEGIARTI000000000001');
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la source' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('does not present a cached later copy as verified', () => {
    render(<LegalNoteSource result={{ ...result, status: 'cached-later' }} onClose={vi.fn()} />);

    expect(screen.getByText(/non vérifiée/)).not.toBeNull();
  });
});
