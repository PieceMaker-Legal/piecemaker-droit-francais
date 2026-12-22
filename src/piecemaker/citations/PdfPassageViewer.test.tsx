import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { PdfPassageViewer } from '@/piecemaker/citations/PdfPassageViewer';

const pdfjs = vi.hoisted(() => ({ getDocument: vi.fn(), GlobalWorkerOptions: { workerSrc: '' } }));
vi.mock('pdfjs-dist', () => pdfjs);
vi.mock('@/shared/api', () => ({ api: { readFileBlob: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }) } }));
afterEach(() => { vi.clearAllMocks(); vi.unstubAllGlobals(); });

test('closing a PDF during loading destroys its loading task and worker', async () => {
  const destroy = vi.fn(async () => {});
  pdfjs.getDocument.mockReturnValue({ promise: new Promise(() => {}), destroy });
  const view = render(<PdfPassageViewer file={{ name: 'exemple.pdf', path: '/exemple.pdf' }} projectId="example" passage={{ quote: 'Texte fictif.', nonce: 1 }} isSidebar onClose={vi.fn()} />);
  await waitFor(() => expect(pdfjs.getDocument).toHaveBeenCalledOnce());
  view.unmount();
  expect(destroy).toHaveBeenCalledOnce();
});

test('closing a loaded PDF destroys its owning task without calling a removed document API', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const destroy = vi.fn(async () => {});
  const document = { numPages: 1, getPage: async () => ({ getTextContent: async () => ({ items: [] }), getViewport: () => ({ width: 100, height: 100 }) }) };
  pdfjs.getDocument.mockReturnValue({ promise: Promise.resolve(document), destroy });
  const view = render(<PdfPassageViewer file={{ name: 'exemple.pdf', path: '/exemple.pdf' }} projectId="example" passage={{ quote: 'Texte fictif.', nonce: 1 }} isSidebar onClose={vi.fn()} />);
  await waitFor(() => expect(view.queryByText('Chargement…')).toBeNull());
  view.unmount();
  expect(destroy).toHaveBeenCalledOnce();
});

test('closes the PDF reader from its header', () => {
  const onClose = vi.fn();
  render(<PdfPassageViewer file={{ name: 'exemple.pdf', path: '/exemple.pdf' }} projectId="example" passage={{ quote: 'Texte fictif.', nonce: 1 }} isSidebar onClose={onClose} />);

  fireEvent.click(screen.getByRole('button', { name: 'Fermer le PDF' }));

  expect(onClose).toHaveBeenCalledOnce();
});

test('affiche la deuxième page et surligne les deux lignes de la citation', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as CanvasRenderingContext2D);
  const scroll = vi.fn();
  const previous = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = scroll;
  const renderPage = vi.fn(() => ({ promise: Promise.resolve(), cancel: vi.fn() }));
  const getPage = async (number: number) => ({
    getTextContent: async () => ({ items: (number === 2 ? ['Le délai', 'est court.'] : ['Autre page']).map((str, index) => ({
      str, transform: [12, 0, 0, 12, 20, 150 - index * 20], width: 60, height: 12,
    })) }),
    getViewport: () => ({ width: 100, height: 200, scale: 1, transform: [1, 0, 0, -1, 0, 200] }),
    render: renderPage,
  });
  pdfjs.getDocument.mockReturnValue({ promise: Promise.resolve({ numPages: 2, getPage }), destroy: vi.fn() });
  try {
    const view = render(<PdfPassageViewer file={{ name: 'exemple.pdf', path: '/exemple.pdf' }} projectId="example" passage={{ quote: 'Le délai est court.', nonce: 1 }} isSidebar onClose={vi.fn()} />);
    await waitFor(() => expect(view.container.querySelectorAll('mark')).toHaveLength(2));
    expect([...view.container.querySelectorAll('mark')].map((mark) => mark.style.top)).toEqual(['38px', '58px']);
    expect(scroll).toHaveBeenCalledOnce();
    expect(renderPage).toHaveBeenCalledOnce();
  } finally {
    HTMLElement.prototype.scrollIntoView = previous;
  }
});

test.each(['scan', 'illisible'])('revient au texte extrait pour un PDF %s', async (kind) => {
  const onUnavailable = vi.fn();
  const pdf = { numPages: 1, getPage: async () => ({ getTextContent: async () => ({ items: [] }) }) };
  pdfjs.getDocument.mockImplementation(() => ({ promise: kind === 'scan' ? Promise.resolve(pdf) : Promise.reject(new Error('PDF illisible')), destroy: vi.fn() }));
  render(<PdfPassageViewer file={{ name: 'exemple.pdf', path: '/exemple.pdf' }} projectId="example" passage={{ quote: 'Le délai est court.', nonce: 1 }} isSidebar onClose={vi.fn()} onUnavailable={onUnavailable} />);
  await waitFor(() => expect(onUnavailable).toHaveBeenCalledOnce());
});
