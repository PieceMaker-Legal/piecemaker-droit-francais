import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { PptxViewer } from '@/modules/piecemaker-pptx';
import { clearCitationPassage, setCitationPassage } from '@/piecemaker/citations/citationPassage';

const { readFileBlob, find } = vi.hoisted(() => ({ readFileBlob: vi.fn(), find: vi.fn(() => [1]) }));
vi.mock('@/shared/api', () => ({ api: { readFileBlob } }));
vi.mock('@pptx-editor.dev/react', () => ({
  PptxEditor: Object.assign(
    ({ document, mode, children }: { document: Uint8Array; mode: string; children: ReactNode }) =>
      <div>{mode}-{document[0]}{children}</div>,
    { SlideRail: { Collapse: () => null, Expand: () => null } },
  ),
  useEditorState: () => 'ready',
  useOpenFailure: () => ({}),
  usePptxEditor: () => null,
  useDocumentSearch: () => ({ find, clear: vi.fn() }),
}));

const props = { projectId: 'exemple', path: 'support.pptx', onClose: vi.fn(), fallback: 'Télécharger' };
afterEach(() => {
  clearCitationPassage();
  vi.clearAllMocks();
});

it('ouvre les octets en lecture seule et recherche la citation', async () => {
  setCitationPassage(props.path, 'Ventes');
  readFileBlob.mockResolvedValueOnce(new Response(new Uint8Array([42])));
  render(<PptxViewer {...props} />);
  expect(await screen.findByText('view-42', {}, { timeout: 4500 })).toBeTruthy();
  await waitFor(() => expect(find).toHaveBeenCalledWith('Ventes', { selectFirst: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Fermer la présentation' }));
  expect(props.onClose).toHaveBeenCalledOnce();
});

it('annule la lecture du premier projet et garde le téléchargement si le nouveau fichier est inaccessible', async () => {
  readFileBlob.mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce(new Response(null, { status: 404 }));
  const view = render(<PptxViewer {...props} />);
  view.rerender(<PptxViewer {...props} projectId="autre" />);
  await waitFor(() => expect(readFileBlob.mock.calls[0][2].signal.aborted).toBe(true));
  expect(await screen.findByText('Télécharger')).toBeTruthy();
});
