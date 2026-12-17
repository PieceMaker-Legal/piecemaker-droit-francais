import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { TFunction } from 'i18next';
import { expect, it, onTestFinished, vi } from 'vitest';

import SidebarHeader from '@/modules/sidebar/SidebarHeader';

const mocks = vi.hoisted(() => ({ openCentral: vi.fn(), requestWorkspacePanel: vi.fn() }));

vi.mock('@/modules/piecemaker-workspace-tabs', () => ({
  agentApi: { openCentral: mocks.openCentral },
  requestWorkspacePanel: mocks.requestWorkspacePanel,
  useCentralAgent: () => ({ projectId: 'central' }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/modules/sidebar/GitHubStarBadge', () => ({ default: () => null }));
vi.mock('@/modules/pseudonymization', () => ({ PseudonymizationSystem: () => null }));
vi.mock('@/piecemaker/sidebar-anonymization/AnonymizationLauncher', () => ({ AnonymizationLauncher: () => null }));

it('garde les raccourcis au-dessus des onglets sur ordinateur et mobile', async () => {
  const t = ((key: string) => key) as TFunction;
  const header = (mode: 'projects' | 'conversations') => <div className="md:select-none">
    <SidebarHeader isPWA={false} isMobile={false} isLoading={false} projectsCount={1} runningSessionsCount={0}
      archivedSessionsCount={0} isArchivedSessionsLoading={false} searchFilter="" onSearchFilterChange={vi.fn()}
      onClearSearchFilter={vi.fn()} searchMode={mode} onSearchModeChange={vi.fn()} onRefresh={vi.fn()}
      isRefreshing={false} onCreateProject={vi.fn()} onCollapseSidebar={vi.fn()} t={t} />
  </div>;
  const view = render(header('projects'));
  const { stopSidebar } = await import('@/piecemaker/sidebar-anonymization/bootstrap');
  onTestFinished(() => { act(stopSidebar); });
  const buttons = await screen.findAllByRole('button', { name: 'IDE' });
  expect(buttons).toHaveLength(2);
  for (const button of buttons) {
    expect(button.classList.contains('bg-black')).toBe(true);
    expect(button.nextElementSibling?.textContent).toBe('sessions.centralAgent');
    expect(button.closest('[data-piecemaker-shortcuts]')?.nextElementSibling?.textContent).toContain('search.modeProjects');
  }
  view.rerender(header('conversations'));
  expect(screen.getAllByRole('button', { name: 'IDE' })).toEqual(buttons);
  fireEvent.click(buttons[0]);
  expect(mocks.requestWorkspacePanel).toHaveBeenCalledWith('ide');
  expect(mocks.openCentral).not.toHaveBeenCalled();
  mocks.openCentral.mockResolvedValue({ sessionId: 'agent-central' });
  const selected = vi.fn();
  window.addEventListener('piecemaker:central-session', selected, { once: true });
  fireEvent.click(screen.getAllByRole('button', { name: 'sessions.centralAgent' })[0]);
  await waitFor(() => expect(selected).toHaveBeenCalledWith(expect.objectContaining({ detail: 'agent-central' })));
});
