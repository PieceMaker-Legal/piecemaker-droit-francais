import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resolvePieceRef } from '@/piecemaker/chat/fileRef';
import { CitationPanel } from '@/piecemaker/citations/CitationPanel';
import { startCitationPanel } from '@/piecemaker/citations/bootstrap';
import { fetchCitationSource, fetchLegifranceBlocks } from '@/piecemaker/citations/api';
import { citationPassage, clearCitationPassage } from '@/piecemaker/citations/citationPassage';
import { legifranceQuoteUrl } from '@/piecemaker/citations/legifrance';
import { citationPath, OPEN_IN_EDITOR_EVENT } from '@/piecemaker/editor-tabs/editorPanels';

vi.mock('@/piecemaker/citations/api', () => ({ fetchCitationSource: vi.fn(), fetchLegifranceBlocks: vi.fn() }));
vi.mock('@/piecemaker/chat/fileRef', () => ({ resolvePieceRef: vi.fn(async (ref: string) => ref) }));

const token = 'a'.repeat(64);
const snapshot = {
  title: 'Décision JURITEXT1',
  source: 'Premier extrait. Texte intermédiaire. Deuxième extrait.',
  citation: { ref: 1, verified: true, quotes: [
    { quote: 'Premier extrait.', verification: { verified: true } },
    { quote: 'Deuxième extrait.', verification: { verified: true } },
  ] },
  ranges: [{ start: 0, end: 16, quoteIndex: 0 }, { start: 38, end: 55, quoteIndex: 1 }],
};

beforeEach(() => {
  vi.mocked(fetchCitationSource).mockResolvedValue(snapshot);
  vi.mocked(fetchLegifranceBlocks).mockResolvedValue(null);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.clearAllMocks();
  clearCitationPassage();
});

describe('visionneuse de citations', () => {
  it('ouvre la source, surligne le passage et permet de passer au deuxième extrait', async () => {
    const close = vi.fn();
    const { container } = render(<CitationPanel token={token} onClose={close} />);
    await screen.findByText('Décision JURITEXT1');
    expect(container.querySelector('mark')?.textContent).toBe('Premier extrait.');
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' }));
    fireEvent.click(screen.getByRole('button', { name: 'Extrait suivant' }));
    expect(container.querySelector('mark')?.textContent).toBe('Deuxième extrait.');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(close).toHaveBeenCalledOnce();
  });

  it('affiche les alinéas renvoyés par les balises Légifrance et surligne le passage', async () => {
    const quote = 'la faute grave du dirigeant';
    vi.mocked(fetchCitationSource).mockResolvedValue({
      title: 'Arrêt',
      source: 'Texte à plat sans aucune coupure.',
      citation: { ref: 1, decision_id: 'JURITEXT000032872111', verified: true, quotes: [{ quote, verification: { verified: true } }] },
      ranges: [],
    });
    vi.mocked(fetchLegifranceBlocks).mockResolvedValue([
      'Visa sans formule particulière.',
      `La clause tient et ${quote} est caractérisée.`,
    ]);
    const { container } = render(<CitationPanel token={token} onClose={() => {}} />);
    await screen.findByText('Visa sans formule particulière.');
    const page = screen.getByLabelText('Texte source');
    expect(page.classList.contains('piecemaker-decision')).toBe(true);
    expect(page.querySelectorAll('p')).toHaveLength(2);
    expect(container.querySelector('mark')?.textContent).toBe(quote);
    expect(page.textContent).not.toContain('Texte à plat');
  });

  it('signale un extrait introuvable sans inventer de surlignage', async () => {
    vi.mocked(fetchCitationSource).mockResolvedValue({ ...snapshot, ranges: [], citation: { ref: 1, verified: false, quotes: [{ quote: 'Extrait inventé.', verification: { verified: false } }] } });
    const { container } = render(<CitationPanel token={token} onClose={() => {}} />);
    await screen.findByText(/Extrait non retrouvé/);
    expect(container.querySelector('mark')).toBeNull();
    expect(screen.getByLabelText('Texte source').textContent).toBe(snapshot.source);
  });

  it('un lien du chat ouvre la source dans un onglet de l’éditeur', async () => {
    const stop = startCitationPanel();
    const opened: unknown[] = [];
    const record = (event: Event) => opened.push((event as CustomEvent<{ path: unknown }>).detail.path);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, record);
    const link = document.createElement('a');
    link.href = `#piecemaker-citation=${token}`;
    link.textContent = '[1]';
    document.body.appendChild(link);
    try {
      expect(fireEvent.click(link)).toBe(false);
      await waitFor(() => expect(opened).toEqual([citationPath(token, 'Citation [1]')]));
    } finally { stop(); window.removeEventListener(OPEN_IN_EDITOR_EVENT, record); link.remove(); }
  });

  it('une citation de fichier ouvre la visionneuse classique même si l’extrait est introuvable', async () => {
    vi.mocked(fetchCitationSource).mockResolvedValue({
      title: '.agents/skills/docx-cli/SKILL.md',
      source: '',
      citation: {
        ref: 1,
        kind: 'code',
        doc_id: '.agents/skills/docx-cli/SKILL.md',
        verified: false,
        quotes: [{ quote: 'extrait', verification: { verified: false } }],
      },
      ranges: [],
    });
    const stop = startCitationPanel();
    const opened: unknown[] = [];
    const record = (event: Event) => opened.push((event as CustomEvent<{ path: unknown }>).detail.path);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, record);
    const link = document.createElement('a');
    link.href = `#piecemaker-citation=${token}`;
    link.textContent = '[1]';
    document.body.appendChild(link);
    try {
      fireEvent.click(link);
      await waitFor(() => expect(opened).toEqual(['.agents/skills/docx-cli/SKILL.md']));
      expect(citationPassage('.agents/skills/docx-cli/SKILL.md')?.quote).toBe('extrait');
    } finally { stop(); window.removeEventListener(OPEN_IN_EDITOR_EVENT, record); link.remove(); }
  });

  it('une citation de Markdown converti ouvre la pièce originale', async () => {
    vi.mocked(resolvePieceRef).mockResolvedValueOnce('02_DATA_ROOM/12_Contrat_exemple.pdf');
    vi.mocked(fetchCitationSource).mockResolvedValue({
      title: 'contrat',
      source: 'Contrat de partenariat',
      citation: {
        ref: 1,
        kind: 'document',
        doc_id: 'Fichiers convertis PieceMaker/12_Contrat_exemple.md',
        verified: true,
        quotes: [{ page: 1, quote: 'Contrat de partenariat', verification: { verified: true } }],
      },
      ranges: [],
    });
    const stop = startCitationPanel();
    const opened: unknown[] = [];
    const record = (event: Event) => opened.push((event as CustomEvent<{ path: unknown }>).detail.path);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, record);
    const link = document.createElement('a');
    link.href = `#piecemaker-citation=${token}`;
    link.textContent = '[1]';
    document.body.appendChild(link);
    try {
      fireEvent.click(link);
      await waitFor(() => expect(opened).toEqual(['02_DATA_ROOM/12_Contrat_exemple.pdf']));
      expect(citationPassage('02_DATA_ROOM/12_Contrat_exemple.pdf')?.quote).toBe('Contrat de partenariat');
      expect(citationPassage('02_DATA_ROOM/12_Contrat_exemple.pdf')?.page).toBe(1);
    } finally { stop(); window.removeEventListener(OPEN_IN_EDITOR_EVENT, record); link.remove(); }
  });

  it('une citation de .docx ouvre le fichier Word, pas le panneau Légifrance', async () => {
    vi.mocked(fetchCitationSource).mockResolvedValue({
      title: 'bonjour',
      source: '',
      citation: {
        ref: 3,
        kind: 'document',
        doc_id: 'bonjour.docx',
        verified: false,
        quotes: [{ page: 1, quote: 'Bonjour, Gaston !', verification: { verified: false } }],
      },
      ranges: [],
    });
    const stop = startCitationPanel();
    const opened: unknown[] = [];
    const record = (event: Event) => opened.push((event as CustomEvent<{ path: unknown }>).detail.path);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, record);
    const link = document.createElement('a');
    link.href = `#piecemaker-citation=${token}`;
    link.textContent = '[3]';
    document.body.appendChild(link);
    try {
      fireEvent.click(link);
      await waitFor(() => expect(opened).toEqual(['bonjour.docx']));
    } finally { stop(); window.removeEventListener(OPEN_IN_EDITOR_EVENT, record); link.remove(); }
  });

  it.each([
    ['document', 'notes.txt'],
    ['code', 'main.ts'],
    ['document', 'piece.pdf'],
  ] as const)('une citation %s %s ouvre le fichier, pas Légifrance', async (kind, doc_id) => {
    vi.mocked(fetchCitationSource).mockResolvedValue({
      title: doc_id,
      source: 'Bonjour, Gaston !',
      citation: { ref: 1, kind, doc_id, verified: true, quotes: [{ quote: 'Bonjour, Gaston !', verification: { verified: true } }] },
      ranges: [],
    });
    const stop = startCitationPanel();
    const opened: unknown[] = [];
    const record = (event: Event) => opened.push((event as CustomEvent<{ path: unknown }>).detail.path);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, record);
    const link = document.createElement('a');
    link.href = `#piecemaker-citation=${token}`;
    link.textContent = '[1]';
    document.body.appendChild(link);
    try {
      fireEvent.click(link);
      await waitFor(() => expect(opened).toEqual([doc_id]));
    } finally { stop(); window.removeEventListener(OPEN_IN_EDITOR_EVENT, record); link.remove(); }
  });

  it('une citation d’article Légifrance reste dans le panneau source', async () => {
    vi.mocked(fetchCitationSource).mockResolvedValue({
      title: 'Article 1240',
      source: 'Tout fait quelconque de l\'homme',
      citation: { ref: 2, kind: 'article', article_id: 'LEGIARTI000006437041', doc_id: 'code_civil.md', verified: true, quotes: [{ quote: 'Tout fait', verification: { verified: true } }] },
      ranges: [],
    });
    const stop = startCitationPanel();
    const opened: unknown[] = [];
    const record = (event: Event) => opened.push((event as CustomEvent<{ path: unknown }>).detail.path);
    window.addEventListener(OPEN_IN_EDITOR_EVENT, record);
    const link = document.createElement('a');
    link.href = `#piecemaker-citation=${token}`;
    link.textContent = '[2]';
    document.body.appendChild(link);
    try {
      fireEvent.click(link);
      await waitFor(() => expect(opened).toEqual([citationPath(token, 'Citation [2]')]));
    } finally { stop(); window.removeEventListener(OPEN_IN_EDITOR_EVENT, record); link.remove(); }
  });

  it('une source indisponible affiche un message sans détails internes', async () => {
    vi.mocked(fetchCitationSource).mockRejectedValue(new Error('internal path secret'));
    render(<CitationPanel token={token} onClose={() => {}} />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('La source de cette citation est indisponible.'));
    expect(screen.queryByText(/internal path/)).toBeNull();
  });

  it('la copie locale est consultable sans masquer le statut initial et le lien officiel cible l’extrait actif', async () => {
    vi.mocked(fetchCitationSource).mockResolvedValue({ ...snapshot, sourceOrigin: 'decision-cache', citation: {
      ...snapshot.citation, decision_id: 'JURITEXT000007048138', verified: false,
      quotes: snapshot.citation.quotes.map((quote) => ({ ...quote, verification: { verified: false } })),
    } });
    const { container } = render(<CitationPanel token={token} onClose={() => {}} />);
    await screen.findByText(/La citation reste non vérifiée lors de la réponse/);
    expect(container.querySelector('mark')?.textContent).toBe('Premier extrait.');
    const link = screen.getByRole('link', { name: /Ouvrir ce passage sur Légifrance/ });
    expect(link.getAttribute('href')).toBe('https://www.legifrance.gouv.fr/juri/id/JURITEXT000007048138/#:~:text=Premier%20extrait.');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('referrerpolicy')).toBe('no-referrer');
    fireEvent.click(screen.getByRole('button', { name: 'Extrait suivant' }));
    expect(link.getAttribute('href')).toContain('text=Deuxi%C3%A8me%20extrait.');
    expect(container.querySelector('iframe')).toBeNull();
  });
});

it('les liens Légifrance utilisent uniquement le domaine officiel et ciblent chaque segment sans syntaxe parasite', () => {
  expect(legifranceQuoteUrl('CETATEXT000007048138', 'début-fin ... suite, exacte')).toBe('https://www.legifrance.gouv.fr/ceta/id/CETATEXT000007048138/#:~:text=d%C3%A9but%2Dfin&text=suite%2C%20exacte');
  expect(legifranceQuoteUrl('LEGIARTI000032040777', 'tiennent lieu de loi')).toBe('https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040777/#:~:text=tiennent%20lieu%20de%20loi');
  expect(legifranceQuoteUrl('https://evil.example', 'texte')).toBeNull();
  expect(legifranceQuoteUrl(undefined, 'texte')).toBeNull();
});
