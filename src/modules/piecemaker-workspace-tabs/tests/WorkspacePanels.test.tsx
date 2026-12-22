import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useContext, useState } from 'react';
import type { ComponentProps, ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

import { requestWorkspacePanel, withWorkspacePanels } from '@/modules/piecemaker-workspace-tabs';
import { openInEditor } from '@/piecemaker/editor-tabs/editorPanels';
import { useCloseWorkspacePanel } from '@/modules/piecemaker-workspace-tabs/context/WorkspacePanelsContext';
import { WorkspaceViewerContext } from '@/modules/piecemaker-workspace-tabs/context/WorkspaceViewerContext';
import type { AppTab, Project, ServerEvent } from '@/shared/types';

const panels = vi.hoisted(() => ({
  pollWorkspacePanel: vi.fn().mockResolvedValue({ request: null }),
  pollWorkspacePanelClose: vi.fn().mockResolvedValue({ request: null }),
  acknowledgeWorkspacePanel: vi.fn(),
  acknowledgeWorkspacePanelClose: vi.fn(),
}));
vi.mock('@/shared/api', async (original) => ({ ...await original<object>(), ...panels }));

const source = vi.hoisted(() => vi.fn(async () => ['Texte de démonstration']));
vi.mock('@/piecemaker/citations/api', () => ({ fetchLegifranceText: source }));
const search = vi.hoisted(() => vi.fn(async () => [{ title: 'Résultat de démonstration', url: 'https://example.net/resultat', snippet: 'Extrait' }]));
vi.mock('@/piecemaker/editor-tabs/webSearchApi', () => ({ fetchWebSearch: search }));

const socket = vi.hoisted(() => ({ listeners: new Set<(event: ServerEvent) => void>() }));

vi.mock('@/modules/piecemaker-workspace-tabs/WorkspaceViewer', () => ({ WorkspaceViewer: vi.fn() }));
vi.mock('@/shared/context/WebSocketContext', () => ({
  useWebSocket: () => ({
    subscribe: (listener: (event: ServerEvent) => void) => {
      socket.listeners.add(listener);
      return () => socket.listeners.delete(listener);
    },
  }),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/modules/plugins', () => ({
  PluginIcon: () => <svg />,
  usePlugins: () => ({ plugins: [
    { name: 'example', displayName: 'Exemple', enabled: true },
    { name: 'other', displayName: 'Autre', enabled: true },
    { name: 'piecemaker-artifacts', displayName: 'Artefacts', enabled: true },
    { name: 'piecemaker-tabular-review', displayName: 'Tabular Review', enabled: true },
    { name: 'piecemaker-dossier', displayName: 'Dossier', enabled: true },
  ] }),
  PluginTabContent: ({ pluginName }: { pluginName: string }) => {
    const viewer = useContext(WorkspaceViewerContext);
    return <><input aria-label={`Contenu ${pluginName}`} /><button onClick={() => { viewer?.register(true); viewer?.ide?.setPath('notes.md'); }}>Ouvrir l’éditeur</button></>;
  },
}));
vi.mock('@/modules/file-tree', () => ({ FileTree: () => <div>Fichiers du dossier</div> }));
vi.mock('@/modules/git-panel', () => ({ GitPanel: () => <div>Git</div> }));
vi.mock('@/modules/browser-use', () => ({ useBrowserUseEnabled: () => true, BrowserUsePanel: () => <div>Navigateur</div> }));

function FileControls() {
  const close = useCloseWorkspacePanel();
  const viewer = useContext(WorkspaceViewerContext);
  return <>
    <button onClick={() => close?.('files')}>Fermer les fichiers</button>
    <button onClick={() => viewer?.register(false)}>Fermer le document</button>
  </>;
}

const Workspace = withWorkspacePanels((props) => <div>
  <FileControls />
  <div data-testid="main">{props.activeTab}</div>
  <a href="https://example.org/page">Lien externe</a>
  <a href="https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000000000001/">Lien officiel</a>
  {(['chat', 'shell', 'files', 'plugin:example', 'plugin:other'] as AppTab[]).map((tab) => <button key={tab} onClick={() => props.setActiveTab(tab)}>{tab}</button>)}
</div>);

const newSession = vi.hoisted(() => vi.fn());
vi.mock('@/piecemaker/projectState', async (original) => ({
  ...await original<object>(),
  useOptionalProjectCommandState: () => ({ handleNewSession: newSession }),
}));
vi.mock('@/modules/piecemaker-workspace-tabs/WorkspaceIconTabs', () => ({ WorkspaceIconTabs: () => <div>Onglets</div> }));
vi.mock('@/modules/piecemaker-workspace-tabs/SecondChat', () => ({
  default: ({ session, onSession }: { session: string | null; onSession: (id: string) => void }) =>
    <button onClick={() => onSession('second')}>{session || 'Chat vierge'}</button>,
}));

async function renderBody(ui: ReactElement) {
  const view = render(ui);
  await waitFor(() => expect(view.container.querySelector('.piecemaker-workspace-panels')).toBeTruthy(), { timeout: 5000 });
  return view;
}

function Harness({ session = false, newSessionTrigger = 0 }: { session?: boolean; newSessionTrigger?: number }) {
  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const project = { projectId: 'example', path: '/tmp/example', fullPath: '/tmp/example' } as Project;
  const props: ComponentProps<typeof Workspace> = {
    newSessionTrigger, activeTab, setActiveTab, selectedProject: project, selectedSession: session ? { id: 'existing' } as ComponentProps<typeof Workspace>['selectedSession'] : null, isMobile: false,
    isLoading: false, onShowSettings: vi.fn(), onProjectSelect: vi.fn(), onProjectsRefresh: vi.fn(),
  };
  return <Workspace {...props} />;
}

it('garde chat ou terminal au centre et ouvre plusieurs cards indépendantes', async () => {
  await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  fireEvent.click(screen.getByRole('button', { name: 'plugin:other' }));
  expect(screen.getByTestId('main').textContent).toBe('chat');
  expect(screen.getByLabelText('Contenu example')).toBeTruthy();
  expect(screen.getByLabelText('Contenu other')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'shell' }));
  expect(screen.getByTestId('main').textContent).toBe('shell');
  expect(screen.getByLabelText('Contenu example')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Fermer Exemple' }));
  expect(screen.queryByLabelText('Contenu example')).toBeNull();
  expect(screen.getByLabelText('Contenu other')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  expect(screen.getByLabelText('Contenu example')).toBeTruthy();
});

it('agrandit puis restaure une card sans perdre son contenu ni les autres volets', async () => {
  await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  fireEvent.click(screen.getByRole('button', { name: 'files' }));
  fireEvent.change(screen.getByLabelText('Contenu example'), { target: { value: 'Brouillon fictif' } });
  fireEvent.click(screen.getByRole('button', { name: 'Agrandir Exemple' }));
  expect(screen.getByTestId('main').closest('[hidden]')).toBeTruthy();
  expect(screen.getByText('Fichiers du dossier').closest('[hidden]')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Réduire Exemple' }));
  expect(screen.getByTestId('main').closest('[hidden]')).toBeNull();
  expect((screen.getByLabelText('Contenu example') as HTMLInputElement).value).toBe('Brouillon fictif');
  expect(screen.getByText('Fichiers du dossier').closest('[hidden]')).toBeNull();
});

it('agrandit une card ouverte avant de revenir à la conversation', async () => {
  await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  fireEvent.click(screen.getByRole('button', { name: 'chat' }));
  fireEvent.click(screen.getByRole('button', { name: 'Agrandir Exemple' }));
  expect(screen.getByTestId('main').closest('[hidden]')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Réduire Exemple' })).toBeTruthy();
});

it('garde le volet agrandi à gauche et ouvre le nouvel éditeur à droite', async () => {
  await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  fireEvent.click(screen.getByRole('button', { name: 'Agrandir Exemple' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir l’éditeur' }));
  const columns = Array.from(document.querySelectorAll('.piecemaker-workspace-column'));
  expect(screen.getByRole('button', { name: 'Réduire Exemple' })).toBeTruthy();
  expect(columns[0].querySelector('[aria-label="Contenu example"]')).toBeTruthy();
  expect(columns[1].getAttribute('aria-label')).toBe('Colonne visionneuse');
  expect(columns[1].hasAttribute('hidden')).toBe(false);
});

it('déplace à droite le volet Fichiers qui héberge le nouvel éditeur', async () => {
  await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'files' }));
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  fireEvent.click(screen.getByRole('button', { name: 'Agrandir Exemple' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir l’éditeur' }));
  const columns = Array.from(document.querySelectorAll('.piecemaker-workspace-column'));
  expect(screen.getByRole('button', { name: 'Réduire Exemple' })).toBeTruthy();
  expect(columns[0].querySelector('[aria-label="Contenu example"]')).toBeTruthy();
  expect(columns[1].querySelector('.piecemaker-files-panel')).toBeTruthy();
  expect(columns[1].hasAttribute('hidden')).toBe(false);
});

it('ouvre le .docx dès que l’agent l’écrit, sans attendre un afficher', async () => {
  const opened: string[] = [];
  const record = (event: Event) => opened.push((event as CustomEvent<{ path: string }>).detail.path);
  window.addEventListener('piecemaker:open-in-editor', record);
  await renderBody(<Harness />);
  act(() => {
    for (const listener of socket.listeners) {
      listener({ kind: 'tool_use', toolId: 'exec-1', toolName: 'Bash', toolInput: { command: 'docx create bonjour.docx --text bonjour' } });
    }
  });
  expect(opened).toEqual(['bonjour.docx']);
  act(() => {
    for (const listener of socket.listeners) {
      listener({ kind: 'tool_use', toolId: 'exec-2', toolName: 'Bash', toolInput: { command: 'docx read bonjour.docx' } });
    }
  });
  window.removeEventListener('piecemaker:open-in-editor', record);
  expect(opened).toEqual(['bonjour.docx']);
});

it('ouvre le volet Dossier sur la chronologie quand le LLM appelle l’outil tabular_review_index', async () => {
  await renderBody(<Harness />);
  const viewRequests: unknown[] = [];
  const recordView = () => viewRequests.push((window as unknown as Record<string, unknown>).__piecemakerDossierView);
  window.addEventListener('piecemaker:dossier-view', recordView);
  act(() => {
    for (const listener of socket.listeners) listener({ kind: 'tool_use', toolId: 'outil-1', toolName: 'mcp__piecemaker__tabular_review_index', toolInput: { action: 'lister' } });
  });
  window.removeEventListener('piecemaker:dossier-view', recordView);
  expect(screen.getByLabelText('Contenu piecemaker-dossier')).toBeTruthy();
  expect(screen.getByTestId('main').textContent).toBe('chat');
  expect(viewRequests).toEqual(['chronology']);
});

it('permet de redimensionner le dock au clavier', async () => {
  await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'files' }));
  expect(screen.queryByRole('navigation', { name: 'Vues du dossier' })).toBeNull();
  const divider = screen.getByRole('separator', { name: 'Largeur des volets' });
  fireEvent.keyDown(divider, { key: 'ArrowLeft' });
  expect(divider.getAttribute('aria-valuenow')).toBe('50');
  fireEvent.keyDown(divider, { key: 'ArrowRight' });
  expect(divider.getAttribute('aria-valuenow')).toBe('48');
});

it('ouvre les fichiers et les artefacts à côté de la session puis rétablit les volets précédents', async () => {
  const { rerender } = await renderBody(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'shell' }));
  fireEvent.click(screen.getByRole('button', { name: 'plugin:example' }));
  const main = screen.getByTestId('main');
  act(() => requestWorkspacePanel('ide'));
  expect(main.textContent).toBe('chat');
  expect(main.closest('[hidden]')).toBeNull();
  expect(main.closest('[data-ide="true"]')).toBeTruthy();
  expect(screen.getByText('Fichiers du dossier').closest('[hidden]')).toBeNull();
  const gallery = screen.getByLabelText('Contenu piecemaker-artifacts');
  expect(gallery.closest('.piecemaker-files-viewer')).toBeTruthy();
  expect(gallery.closest('[hidden]')).toBeNull();
  expect(screen.getByLabelText('Contenu example').closest('[hidden]')).toBeTruthy();
  act(() => requestWorkspacePanel('plugin:piecemaker-artifacts'));
  expect(screen.getAllByLabelText('Contenu piecemaker-artifacts')).toHaveLength(1);
  act(() => openInEditor('/tmp/example/notes.md'));
  fireEvent.click(screen.getByRole('button', { name: 'Ouvrir l’éditeur' }));
  act(() => requestWorkspacePanel('plugin:piecemaker-artifacts'));
  expect(main.closest('[data-ide-path]')?.getAttribute('data-ide-path')).toBe('notes.md');
  const toggle = screen.getByRole('button', { name: 'Masquer l’arborescence de fichiers' });
  const explorer = toggle.closest('.piecemaker-explorer-header');
  expect(explorer).toBeTruthy();
  fireEvent.click(toggle);
  expect(screen.getByText('Fichiers du dossier').closest('[hidden]')).toBeTruthy();
  const restore = screen.getByRole('button', { name: 'Afficher l’arborescence de fichiers' });
  expect(restore.closest('header')).toBe(explorer);
  fireEvent.click(restore);
  expect(screen.queryByRole('button', { name: 'Chronologie' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Parties' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Index' })).toBeNull();
  expect(screen.getByText('Fichiers du dossier').closest('[hidden]')).toBeNull();
  expect(screen.getByLabelText('Filtrer les fichiers')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Artefacts du dossier' }));
  expect(gallery.closest('[hidden]')).toBeNull();
  act(() => openInEditor('/tmp/example/notes.md'));
  expect(gallery.closest('[hidden]')).toBeTruthy();
  expect(screen.queryByLabelText('Fermer IDE')).toBeNull();
  fireEvent.click(screen.getByText('Fermer les fichiers'));
  expect(main.closest('[data-ide="true"]')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Fermer le document' }));
  expect(gallery.closest('[hidden]')).toBeNull();
  expect(main.closest('[data-ide="true"]')).toBeTruthy();
  rerender(<Harness newSessionTrigger={1} />);
  expect(main.closest('[data-ide="true"]')).toBeNull();
  expect(screen.getByTestId('main')).toBe(main);
  expect(screen.getByLabelText('Contenu example').closest('[hidden]')).toBeNull();
  expect(screen.queryByText('Fichiers du dossier')).toBeNull();
});

it('conserve le chat principal quand on ouvre et ferme une conversation parallèle', async () => {
  await renderBody(<Harness session />);
  const main = screen.getByTestId('main');
  fireEvent.click(screen.getByLabelText('Démarrer une autre conversation'));
  fireEvent.click(await screen.findByLabelText('Fermer la conversation parallèle'));
  expect(screen.getByTestId('main')).toBe(main);
  expect(newSession).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText('Nouvelle conversation'));
  expect(newSession).toHaveBeenCalledWith(expect.objectContaining({ projectId: 'example' }));
});

it('ouvre une nouvelle conversation sur place et conserve les onglets de chaque volet', async () => {
  newSession.mockClear();
  const { rerender } = await renderBody(<Harness session />);
  act(() => requestWorkspacePanel('ide'));
  const main = screen.getByTestId('main');
  const files = screen.getByText('Fichiers du dossier');
  fireEvent.click(screen.getByLabelText('Nouvelle conversation'));
  rerender(<Harness newSessionTrigger={1} />);
  expect(main.closest('[data-ide="true"]')).toBeTruthy();
  expect(screen.getByText('Fichiers du dossier')).toBe(files);
  for (const label of ['Nouvelle conversation', 'Démarrer une autre conversation', 'Fermer la conversation principale']) {
    expect(screen.queryByLabelText(label)).toBeNull();
  }
  rerender(<Harness session newSessionTrigger={1} />);
  fireEvent.click(screen.getByLabelText('Démarrer une autre conversation'));
  const second = within(await screen.findByLabelText('Conversation parallèle'));
  fireEvent.click(await second.findByText('Chat vierge'));
  const first = within(screen.getByLabelText('Conversation principale'));
  fireEvent.click(first.getByRole('tab', { name: 'Tabular Review' }));
  expect(second.getByRole('tab', { name: 'Chat' }).getAttribute('aria-selected')).toBe('true');
  fireEvent.click(second.getByRole('tab', { name: 'Tabular Review' }));
  expect(screen.getAllByLabelText('Contenu piecemaker-tabular-review')).toHaveLength(2);
  fireEvent.click(second.getByRole('tab', { name: 'Chat' }));
  fireEvent.click(second.getByLabelText('Nouvelle conversation'));
  expect(second.getByText('Chat vierge')).toBeTruthy();
  expect(first.getByRole('tab', { name: 'Tabular Review' }).getAttribute('aria-selected')).toBe('true');
  expect(newSession).toHaveBeenCalledTimes(1);
  fireEvent.click(second.getByText('Chat vierge'));
  fireEvent.click(first.getByLabelText('Fermer la conversation principale'));
  expect(second.getByText('second')).toBeTruthy();
  fireEvent.click(second.getByLabelText('Fermer la conversation parallèle'));
  expect(screen.queryByRole('tab', { name: 'Chat' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Nouvelle conversation' }));
  expect(newSession).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('tab', { name: 'Chat' })).toBeTruthy();
  expect(screen.getByText('Fichiers du dossier')).toBe(files);
});

it('bloque les ouvertures automatiques de l’agent uniquement dans l’IDE', async () => {
  await renderBody(<Harness />);
  const opened = vi.fn();
  window.addEventListener('piecemaker:open-in-editor', opened);
  try {
    act(() => requestWorkspacePanel('ide'));
    act(() => {
      requestWorkspacePanel('plugin:other');
      requestWorkspacePanel('shell');
      for (const listener of socket.listeners) {
        listener({ kind: 'tool_use', toolId: 'auto-word', toolName: 'Write', toolInput: { file_path: 'autre.docx' } });
        listener({ kind: 'tool_use', toolId: 'auto-index', toolName: 'mcp__piecemaker__tabular_review_index', toolInput: { action: 'lister' } });
      }
    });
    expect(screen.getByTestId('main').closest('[data-ide="true"]')).toBeTruthy();
    expect(screen.queryByLabelText('Contenu other')).toBeNull();
    expect(screen.queryByLabelText('Contenu piecemaker-dossier')).toBeNull();
    expect(opened).not.toHaveBeenCalled();
    act(() => requestWorkspacePanel('chat'));
    act(() => requestWorkspacePanel('plugin:other'));
    expect(screen.getByLabelText('Contenu other')).toBeTruthy();
  } finally {
    window.removeEventListener('piecemaker:open-in-editor', opened);
  }
});

it('conserve le tableau et le chat dans le volet droit de l’IDE', async () => {
  await renderBody(<Harness />);
  const main = screen.getByTestId('main');
  expect(screen.queryByRole('tab', { name: 'Tabular Review' })).toBeNull();
  act(() => requestWorkspacePanel('ide'));
  const tab = screen.getByRole('tab', { name: 'Tabular Review' });
  expect(tab.getAttribute('aria-selected')).toBe('false');
  fireEvent.click(tab);
  const review = screen.getByLabelText('Contenu piecemaker-tabular-review');
  expect(review.closest('.piecemaker-workspace-primary')).toBe(main.closest('.piecemaker-workspace-primary'));
  expect(main.closest('[hidden]')).toBeTruthy();
  fireEvent.click(screen.getByRole('tab', { name: 'Chat' }));
  expect(main.closest('[hidden]')).toBeNull();
  expect(review.closest('[hidden]')).toBeTruthy();
  fireEvent.click(tab);
  expect(screen.getByLabelText('Contenu piecemaker-tabular-review')).toBe(review);
  expect(review.closest('[hidden]')).toBeNull();
});

it('conserve la session et la page Web et consulte le texte Légifrance dans le même volet', async () => {
  await renderBody(<Harness />);
  const main = screen.getByTestId('main');
  act(() => requestWorkspacePanel('ide'));
  fireEvent.click(screen.getByText('Lien externe'));
  const frame = screen.getByTitle('example.org');
  expect(frame.getAttribute('src')).toBe('https://example.org/page');
  expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
  expect(main.closest('[hidden]')).toBeTruthy();
  fireEvent.click(screen.getByRole('tab', { name: 'Chat' }));
  expect(screen.getByTestId('main')).toBe(main);
  expect(main.closest('[hidden]')).toBeNull();
  expect(frame.closest('[hidden]')).toBeTruthy();
  fireEvent.click(screen.getByRole('tab', { name: 'Web' }));
  expect(screen.getByTitle('example.org')).toBe(frame);
  fireEvent.click(screen.getByRole('tab', { name: 'Chat' }));
  fireEvent.click(screen.getByText('Lien officiel'));
  await screen.findByText('Texte de démonstration');
  expect(source).toHaveBeenCalledWith('LEGIARTI000000000001', expect.any(AbortSignal));
  expect(screen.queryByTitle('example.org')).toBeNull();
  fireEvent.click(screen.getByLabelText('Fermer le site'));
  expect(main.closest('[hidden]')).toBeNull();
  expect(screen.getByRole('tab', { name: 'Web' }).getAttribute('aria-selected')).toBe('false');
});

it('cherche sur le web ou ouvre une adresse depuis la barre de l’onglet Web', async () => {
  render(<Harness />);
  act(() => requestWorkspacePanel('ide'));
  fireEvent.click(screen.getByRole('tab', { name: 'Web' }));
  const bar = () => screen.getByRole('searchbox', { name: 'Rechercher ou saisir une adresse' });
  fireEvent.change(bar(), { target: { value: 'responsabilité civile' } });
  fireEvent.submit(bar());
  fireEvent.click(await screen.findByText('Résultat de démonstration'));
  expect(search).toHaveBeenCalledWith('responsabilité civile', expect.any(AbortSignal));
  expect(screen.getByTitle('example.net').getAttribute('src')).toBe('https://example.net/resultat');
  expect((bar() as HTMLInputElement).value).toBe('https://example.net/resultat');
  fireEvent.change(bar(), { target: { value: 'example.com/page' } });
  fireEvent.submit(bar());
  expect(screen.getByTitle('example.com').getAttribute('src')).toBe('https://example.com/page');
});

it('acquitte les demandes du serveur sans ouvrir ni fermer de document dans l’IDE', async () => {
  const change = vi.fn();
  window.addEventListener('piecemaker:open-in-editor', change);
  window.addEventListener('piecemaker:close-in-editor', change);
  try {
    await renderBody(<Harness />);
    act(() => requestWorkspacePanel('ide'));
    panels.pollWorkspacePanel.mockResolvedValueOnce({ request: { id: 'ouverture', tab: 'files', document: 'autre.docx' } });
    panels.pollWorkspacePanelClose.mockResolvedValueOnce({ request: { id: 'fermeture', tab: 'files', document: 'note.docx' } });
    await waitFor(() => expect(panels.acknowledgeWorkspacePanelClose).toHaveBeenCalledWith('/tmp/example', 'fermeture'));
    expect(panels.acknowledgeWorkspacePanel).toHaveBeenCalledWith('/tmp/example', 'ouverture');
    expect(change).not.toHaveBeenCalled();
  } finally {
    window.removeEventListener('piecemaker:open-in-editor', change);
    window.removeEventListener('piecemaker:close-in-editor', change);
  }
});
