import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveLegalNoteSource } from '@/modules/piecemaker-docx/index.js';

test('preserves the article version dates and verifies its exact passage', () => {
  const result = resolveLegalNoteSource({
    kind: 'article', id: 'LEGIARTI000000000001', title: 'Article fictif', text: 'Texte officiel fictif, version une.',
    quotes: [{ quote: 'version une' }], completeness: 'complete', validFrom: '2024-01-01', validTo: '2025-01-01', requestedDate: '2024-05-01',
  });

  assert.equal(result.status, 'verified');
  assert.equal(result.source.validFrom, '2024-01-01');
  assert.equal(result.source.requestedDate, '2024-05-01');
  assert.equal(result.source.officialUrl, 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000000000001/');
  assert.equal(result.matches[0].quote, 'version une');
});

test('marks duplicate passages ambiguous and reports a missing annex on partial text', () => {
  const ambiguous = resolveLegalNoteSource({
    kind: 'case', id: 'JURITEXT000000000001', title: 'Décision fictive',
    text: 'Motifs fictifs. Passage répété. Autres motifs. Passage répété.',
    quotes: [{ quote: 'Passage répété' }], completeness: 'complete',
  });
  assert.equal(ambiguous.status, 'ambiguous');

  const partial = resolveLegalNoteSource({
    kind: 'case', id: 'CETATEXT000000000001', title: 'Décision partielle', text: 'Extrait fictif.',
    quotes: [{ quote: 'Extrait fictif' }], completeness: 'partial', requestedAnnexes: ['annexe-fictive'], availableAnnexes: [],
  });
  assert.equal(partial.status, 'partial');
  assert.deepEqual(partial.source.missingAnnexes, ['annexe-fictive']);
});

test('labels a later decision cache as consultable but not verified', () => {
  const result = resolveLegalNoteSource({
    kind: 'case', id: 'JURITEXT000000000001', title: 'Décision fictive', text: 'Copie du cache fictif.',
    quotes: [{ quote: 'Copie du cache fictif' }], completeness: 'complete', sourceOrigin: 'decision-cache',
  });

  assert.equal(result.status, 'cached-later');
  assert.equal(result.source.officialUrl, 'https://www.legifrance.gouv.fr/juri/id/JURITEXT000000000001/');
});

test('rejects unknown official identifiers and invalid passages', () => {
  assert.throws(() => resolveLegalNoteSource({
    kind: 'article', id: 'ARTICLE_FICTIF', title: 'Article fictif', text: 'Texte fictif.', quotes: [{ quote: 'absent' }], completeness: 'complete',
  }));
});
