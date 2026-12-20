import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { WorkspaceFilesPanel } from '@/modules/piecemaker-workspace-tabs/WorkspaceFilesPanel';

vi.mock('react-i18next', async (original) => ({ ...await original<object>(), useTranslation: () => ({ t: (key: string) => key }) }));
const link = vi.hoisted(() => vi.fn(async () => ({ ok: true })));
vi.mock('@/shared/api', () => ({
  authenticatedFetch: link,
  api: {
    getFiles: async () => ({ ok: true, json: async () => [
      { type: 'directory', name: '.claude', path: '/test/.claude' },
      { type: 'directory', name: 'notes.v1', path: '/test/notes.v1', children: [
        { type: 'directory', name: '.grok', path: '/test/notes.v1/.grok', children: [
          { type: 'file', name: 'exemple.md', path: '/test/notes.v1/.grok/exemple.md' },
        ] },
      ] },
      { type: 'file', name: '.env', path: '/test/.env' },
    ] }),
  },
}));

it.each(['simple', 'compact', 'detailed'])('masque uniquement les dossiers commençant par un point en vue %s', async (mode) => {
  localStorage.setItem('file-tree-view-mode', mode);
  render(<WorkspaceFilesPanel
    label="Fichiers" selectedProject={{ projectId: 'test', displayName: 'Test', path: '/test', fullPath: '/test' }}
    documentOpen={false} expanded={false} hidden={false} style={{}}
    onSlots={vi.fn()} onToggleExpand={vi.fn()} onClose={vi.fn()}
  />);
  const toggle = screen.getByRole('button', { name: 'Masquer les dossiers commençant par un point', pressed: true });
  const hidden = (name: string) => Boolean(screen.getByText(name).closest('[hidden]'));
  await screen.findByText('.claude');
  expect(hidden('.claude')).toBe(true);
  expect(hidden('.env')).toBe(false);
  expect(hidden('notes.v1')).toBe(false);
  fireEvent.click(screen.getByText('notes.v1'));
  await waitFor(() => expect(hidden('.grok')).toBe(true));
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-pressed')).toBe('false');
  expect(hidden('.claude')).toBe(false);
  expect(hidden('.grok')).toBe(false);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'exemple' } });
  await screen.findByText('exemple.md');
  expect(hidden('exemple.md')).toBe(false);
  fireEvent.click(toggle);
  expect(hidden('exemple.md')).toBe(true);
});

it('ajoute le fichier imbriqué aux artefacts depuis son menu', async () => {
  render(<WorkspaceFilesPanel label="Fichiers" selectedProject={{ projectId: 'test', displayName: 'Test', path: '/test', fullPath: '/test' }}
    documentOpen={false} expanded={false} hidden={false} style={{}} onSlots={vi.fn()} onToggleExpand={vi.fn()} onClose={vi.fn()} />);
  fireEvent.click(await screen.findByText('notes.v1'));
  fireEvent.click(screen.getByRole('button', { name: 'Masquer les dossiers commençant par un point' }));
  fireEvent.click(screen.getByText('.grok'));
  const icon = screen.getByText('exemple.md').closest('.group')!.querySelector('svg')!;
  fireEvent.click(icon);
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Ajouter aux artefacts' }));
  await screen.findByText('Ajouté aux artefacts');
  expect(link).toHaveBeenCalledWith('/api/piecemaker/artifacts/link?projectId=test', expect.objectContaining({ body: JSON.stringify({ path: 'notes.v1/.grok/exemple.md' }) }));
});
