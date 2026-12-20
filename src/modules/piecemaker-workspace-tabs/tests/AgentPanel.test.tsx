import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { withWorkspacePanels, WorkspaceIconTabs } from '@/modules/piecemaker-workspace-tabs';
import { AgentChatCard } from '@/modules/piecemaker-workspace-tabs/agent/AgentCards';
import { AgentPanel } from '@/modules/piecemaker-workspace-tabs/agent/AgentPanel';
import { openInEditor } from '@/piecemaker/editor-tabs/editorPanels';
import { ThemeProvider } from '@/shared/context/ThemeContext';
import type { AgentState, AgentThread } from '@/modules/piecemaker-workspace-tabs/agent/agentApi';
import type { AppTab, Project, ProjectSession } from '@/shared/types';

const calls = vi.hoisted(() => ({ list: [] as Array<{ url: string; body?: unknown; method?: string }>, state: null as unknown, agentSession: null as string | null, pair: null as unknown, rejectSettings: false }));

vi.mock('@/shared/authToken', () => ({
  authenticatedFetch: (url: string, options?: RequestInit) => fetch(url, options),
  requestJson: vi.fn(async (url: string, body?: unknown, method?: string) => {
    calls.list.push({ url, body, method });
    if (url.endsWith('/settings') && calls.rejectSettings) throw new Error('Réglage refusé');
    if (url.includes('/state?')) return calls.state;
    if (url.includes('/session?')) return { sessionId: calls.agentSession };
    if (url.endsWith('/central')) return { project: CENTRAL, projectId: 'central', sessionId: 'agent-1' };
    if (url.includes('/case?')) return calls.pair;
    if (url.endsWith('/case/goal')) return { ...(calls.pair as object), goals: [{ name: (body as { goal: string }).goal, goal: (body as { text: string }).text, memory: '', archive: '' }] };
    if (url.endsWith('/case/about') || url.endsWith('/case/roadmap')) return { ...(calls.pair as object), ...(url.endsWith('/about') ? { about: (body as { text: string }).text } : { roadmap: (body as { roadmap: unknown }).roadmap }) };
    if (url.endsWith('/deliverable')) {
      const current = calls.state as AgentState;
      calls.state = { ...current, revision: current.revision + 1, deliverables: current.deliverables.map((row) => row.id === (body as { id: string }).id ? { ...row, state: (body as { state: AgentState['deliverables'][number]['state'] }).state } : row) };
      return {};
    }
    return {};
  }),
}));
vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({
  SessionTab: ({ id }: { id: string }) => <p>Session {id}</p>,
}));
vi.mock(import('@/piecemaker/docx'), async (importOriginal) => ({
  ...await importOriginal(),
  DocxDocumentViewer: ({ file }: { file: { path: string } }) => <p>Éditeur Word de {file.path}</p>,
}));
vi.mock(import('@/shared/api'), async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    api: { ...actual.api, sessionDetails: async (id: string) => Response.json({
      data: { sessionId: id, provider: 'claude', project: { projectId: 'fil', fullPath: '/dossiers/exemple-fil' } },
    }) },
  };
});
vi.mock('@/modules/piecemaker-quota/hooks/useProviderCatalogs', () => ({
  useProviderCatalogs: () => ({
    claude: { OPTIONS: [{ value: 'claude-modele', label: 'Claude modèle' }] },
    codex: { OPTIONS: [{ value: 'codex-modele', label: 'Codex modèle' }] },
    mistral: { OPTIONS: [{ value: 'mistral-modele', label: 'Mistral modèle' }] },
  }),
}));
vi.mock('@/shared/context/UiPreferencesContext', () => ({ useUiPreferences: () => ({}) }));
vi.mock('@/modules/chat', () => ({
  ChatInterface: ({ selectedSession, selectedProject }: { selectedSession: ProjectSession; selectedProject: Project }) => (
    <p>Session {selectedSession.id} dans {selectedProject.fullPath}</p>
  ),
}));
vi.mock('@/piecemaker/editor-tabs/editorPanels', () => ({ openInEditor: vi.fn() }));
const CENTRAL = vi.hoisted(() => '/donnees/PieceMaker Agent');
vi.mock('@/modules/piecemaker-workspace-tabs/WorkspaceViewer', () => ({ WorkspaceViewer: vi.fn() }));
vi.mock('@/shared/context/WebSocketContext', () => ({ useWebSocket: () => ({ subscribe: () => () => undefined }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/modules/plugins', () => ({ usePlugins: () => ({ plugins: [] }), PluginTabContent: () => null, PluginIcon: () => <svg /> }));
vi.mock('@/modules/file-tree', () => ({ FileTree: () => null }));
vi.mock('@/modules/git-panel', () => ({ GitPanel: () => null }));
vi.mock('@/modules/browser-use', () => ({ useBrowserUseEnabled: () => false, BrowserUsePanel: () => null }));
vi.mock('@/piecemaker/dossier/api', () => ({ pmGet: vi.fn(async () => ({ active: false })), pmPost: vi.fn() }));

const PROJECT = '/dossiers/Dupont';

const thread: AgentThread = {
  id: 'f1', reminderAt: null, title: 'Rédiger la note de synthèse', provider: 'claude', model: '', projectPath: PROJECT, sessionId: 's1', ackThread: 'Je rédige la note.',
  state: 'working', createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-01T10:00:00Z', resolved: false, replies: [], error: null,
};

function state(): AgentState {
  return {
    revision: 1,
    settings: { instructions: '', orchestratorProvider: 'auto', orchestratorModel: '', defaultProvider: 'chat', defaultModels: {}, concurrency: { claude: 2, codex: 2, mistral: 2 }, folders: [], recycleAfter: 50 },
    messages: [],
    decisions: [{ id: 'd1', question: 'Quel plan retenir ?', options: [{ label: 'Plan court', consequence: 'Deux parties.' }, { label: 'Plan long', consequence: 'Quatre parties.' }], recommended: 0, chosen: null, closedBy: null, withdrawn: false, owner: { threadId: 'f1' } }],
    threads: [thread],
    deliverables: [],
    schedules: [],
    orchestrator: { running: false, provider: 'claude', sessionId: 'agent-1' },
    providers: [{ provider: 'claude', installed: true, authenticated: true }],
    memory: { text: '', revision: 0, updatedAt: null },
    memorySubjects: { total: 0, names: [] },
    artifacts: [],
    files: [],
    storage: { used: 0, total: 0 },
    central: false,
    dossiers: [],
  };
}

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

beforeEach(() => {
  calls.state = state();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});

afterEach(() => {
  calls.list = [];
  calls.agentSession = null;
  calls.rejectSettings = false;
  vi.unstubAllGlobals();
});

it('liste les fils, les décisions à traiter et ouvre le chat du fil dans le volet sans quitter le coordinateur', async () => {
  render(<MemoryRouter initialEntries={['/session/agent-1']}><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /><Location /></MemoryRouter>);
  expect((await screen.findAllByText('Rédiger la note de synthèse')).length).toBe(2);
  expect(screen.getByRole('tab', { name: 'Fils de discussion' })).toBeTruthy();
  expect(screen.getByText('À traiter')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Plan long/ }));
  await act(async () => undefined);
  expect(calls.list.some((call) => call.url.endsWith('/decision') && (call.body as { option: number }).option === 1)).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: /Rédiger la note de synthèse.*En cours/i }));
  const conversation = await screen.findByText('Session s1 dans /dossiers/exemple-fil');
  expect(conversation.closest('[aria-label="Volet de l’agent"]')).toBeTruthy();
  expect(screen.getByTestId('location').textContent).toBe('/session/agent-1');
  fireEvent.click(screen.getByRole('button', { name: 'Retour aux fils de discussion' }));
  expect(screen.queryByText('Session s1 dans /dossiers/exemple-fil')).toBeNull();
  expect(screen.getByRole('tab', { name: 'Fils de discussion' }).getAttribute('aria-selected')).toBe('true');
});

it('limite le catalogue Auto au fournisseur effectif et envoie le choix par défaut', async () => {
  const data = state();
  data.settings.orchestratorModel = 'codex-modele';
  data.providers = [
    { provider: 'claude', installed: true, authenticated: true },
    { provider: 'codex', installed: true, authenticated: true },
  ];
  data.orchestrator.provider = 'codex';
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  const agentSettings = screen.getByRole('group', { name: 'Agent' });
  const modelSelect = within(agentSettings).getAllByRole('combobox')[1] as HTMLSelectElement;
  expect(Array.from(modelSelect.options, option => option.value)).toEqual(['', 'codex-modele']);
  fireEvent.change(modelSelect, { target: { value: '' } });
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: PROJECT, orchestratorModel: '' }, method: 'PUT' });
});

it('envoie le choix vide pour rétablir le modèle de catalogue d’un fournisseur', async () => {
  const data = state();
  data.settings.defaultModels = { claude: 'claude-modele' };
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  const threadSettings = screen.getByRole('group', { name: 'Fils de discussion' });
  const modelSelect = within(threadSettings).getByRole('combobox', { name: 'Modèle Claude' });
  fireEvent.change(modelSelect, { target: { value: '' } });
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: PROJECT, defaultModels: { claude: '' } }, method: 'PUT' });
});

it('synchronise les entiers positifs sans remplacer la saisie en cours', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    calls.state = state();
    render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
    const instructions = screen.getByRole('textbox', { name: /Instructions du projet/ }) as HTMLTextAreaElement;
    const claude = screen.getByRole('spinbutton', { name: 'Simultanés Claude' }) as HTMLInputElement;
    const codex = screen.getByRole('spinbutton', { name: 'Simultanés Codex' }) as HTMLInputElement;
    expect(claude.value).toBe('2');
    expect(codex.value).toBe('2');
    fireEvent.focus(instructions);
    fireEvent.change(instructions, { target: { value: 'Saisie en cours' } });
    const external = state();
    external.revision = 2;
    external.settings.instructions = 'Modification extérieure';
    external.settings.concurrency = { claude: 4, codex: 7, mistral: 3 };
    calls.state = external;
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(instructions.value).toBe('Saisie en cours');
    expect(claude.value).toBe('4');
    expect(codex.value).toBe('7');
    fireEvent.focus(claude);
    fireEvent.change(claude, { target: { value: '5' } });
    const refreshed = calls.state as AgentState;
    calls.state = { ...refreshed, revision: 3, settings: { ...refreshed.settings, concurrency: { ...refreshed.settings.concurrency, claude: 6 } } };
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(claude.value).toBe('5');
    calls.rejectSettings = true;
    await act(async () => { fireEvent.blur(claude); await Promise.resolve(); });
    expect(claude.value).toBe('6');
    calls.rejectSettings = false;
    for (const value of ['0', '1.5', '']) {
      fireEvent.focus(codex);
      fireEvent.change(codex, { target: { value } });
      fireEvent.blur(codex);
      expect(codex.value).toBe('7');
    }
    const latest = calls.state as AgentState;
    calls.state = { ...latest, revision: 4, settings: { ...latest.settings, concurrency: { ...latest.settings.concurrency, claude: 8 } } };
    fireEvent.focus(claude);
    fireEvent.change(claude, { target: { value: '8' } });
    await act(async () => { fireEvent.blur(claude); await Promise.resolve(); });
    const afterClaude = calls.state as AgentState;
    calls.state = { ...afterClaude, revision: 5, settings: { ...afterClaude.settings, concurrency: { ...afterClaude.settings.concurrency, codex: 9 } } };
    fireEvent.focus(codex);
    fireEvent.change(codex, { target: { value: '9' } });
    await act(async () => { fireEvent.blur(codex); await Promise.resolve(); });
    expect(calls.list.filter(call => typeof call.body === 'object' && call.body && 'concurrency' in call.body).slice(-2).map(call => (call.body as { concurrency: unknown }).concurrency))
      .toEqual([{ claude: 8 }, { codex: 9 }]);
  } finally {
    vi.useRealTimers();
  }
});

it('ouvre la vue personnalisée vide du projet', async () => {
  const projectPath = '/dossiers/vue-fictive';
  const fetcher = vi.fn(async (input: string) => {
    const url = new URL(input, 'http://localhost');
    if (url.pathname.endsWith('/vue-personnalisee')) return Response.json({ code: 'not_found' }, { status: 404 });
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetcher);
  render(<ThemeProvider><MemoryRouter><AgentPanel projectPath={projectPath} projectId="projet-fictif" /></MemoryRouter></ThemeProvider>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Vue personnalisée' }));
  expect(await screen.findByText(/Demandez à l’agent de créer la vue personnalisée/)).toBeTruthy();
  expect(fetcher.mock.calls.some(([input]) => new URL(input, 'http://localhost').pathname.endsWith('/vue-personnalisee'))).toBe(true);
});

const Workspace = withWorkspacePanels((props) => <>
  <output data-testid={`main ${props.selectedProject?.fullPath}`} data-project-id={props.selectedProject?.projectId}>{props.selectedSession?.id}</output>
  <WorkspaceIconTabs activeTab={props.activeTab} setActiveTab={props.setActiveTab} shouldShowTasksTab={false} shouldShowBrowserTab={false} />
  {props.selectedProject?.fullPath === CENTRAL && <AgentChatCard card={{ messageId: 'm1', decisions: [], outputs: [{ kind: 'file', ref: `${PROJECT}/note.docx`, title: 'Note Dupont' }] }} project={CENTRAL} />}
</>);

// The panel body is loaded on first use; under load that can outlast findBy's delay.
beforeAll(async () => { await import('@/modules/piecemaker-workspace-tabs/WorkspacePanels'); });

function Harness({ sessionId, project = PROJECT }: { sessionId: string; project?: string }) {
  const [activeTab, setActiveTab] = useState<AppTab>('chat');
  const props: ComponentProps<typeof Workspace> = {
    activeTab, setActiveTab, selectedProject: { projectId: 'dupont', fullPath: project } as Project, selectedSession: { id: sessionId } as ProjectSession,
    isMobile: false, isLoading: false, onShowSettings: vi.fn(), onProjectSelect: vi.fn(), onProjectsRefresh: vi.fn(),
  };
  return <MemoryRouter><Workspace {...props} /><Location /></MemoryRouter>;
}

it('ouvre le volet de l’agent par défaut dans sa session et le replie depuis la barre du haut', async () => {
  calls.agentSession = 'agent-1';
  render(<Harness sessionId="agent-1" />);
  expect(await screen.findByRole('tab', { name: 'Fils de discussion' })).toBeTruthy();
  const toggle = screen.getByRole('tab', { name: 'tabs.agent' });
  expect(toggle.getAttribute('aria-selected')).toBe('true');
  fireEvent.click(toggle);
  expect(screen.queryByRole('tab', { name: 'Fils de discussion' })).toBeNull();
  fireEvent.click(screen.getByRole('tab', { name: 'tabs.agent' }));
  expect(await screen.findByRole('tab', { name: 'Fils de discussion' })).toBeTruthy();
});

it('n’affiche ni le volet ni le bouton dans une session ordinaire', async () => {
  calls.agentSession = 'agent-1';
  render(<Harness sessionId="autre" />);
  await act(async () => undefined);
  expect(screen.queryByRole('tab', { name: 'tabs.agent' })).toBeNull();
  expect(screen.queryByRole('tab', { name: 'Fils de discussion' })).toBeNull();
});

it('réunit les instructions et les réglages et permet d’arrêter chaque type de tâche', async () => {
  const data = state();
  const at = '2026-01-05T10:00:00Z';
  data.threads = [{ ...thread, reminderAt: at }];
  data.schedules = [
    { id: 's1', kind: 'once', text: 'Message fictif', at, nextRunAt: at, cron: null, thread: null, lastFiredAt: null },
    { id: 's2', kind: 'cron', text: '', at: null, nextRunAt: at, cron: '0 * * * *', thread: { title: 'Routine fictive' }, lastFiredAt: null },
  ];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  expect(await screen.findByRole('textbox', { name: /Instructions du projet/ })).toBeTruthy();
  expect(screen.getByText('Les nouvelles consignes prennent effet dans les nouvelles sessions, au premier tour après recyclage et dans les nouveaux fils.')).toBeTruthy();
  expect(screen.getAllByRole('tab')).toHaveLength(4);
  fireEvent.click(screen.getByRole('tab', { name: 'Tâches planifiées' }));
  for (const [title, kind, id] of [[thread.title, 'reminder', 'f1'], ['Message fictif', 'once', 's1'], ['Routine fictive', 'cron', 's2']]) {
    expect(screen.queryByRole('button', { name: `Arrêter : ${title}` })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: title }));
    const cancel = screen.getByRole('button', { name: `Arrêter : ${title}` });
    expect(cancel.closest('li')?.querySelector('time')?.dateTime).toBe(at);
    fireEvent.click(cancel);
    await act(async () => undefined);
    expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/schedule/cancel', body: { project: PROJECT, kind, id }, method: undefined });
  }
});

it('dit que l’enregistrement de la mémoire générale garde les autres sujets', async () => {
  const data = state();
  data.memorySubjects = { total: 2, names: ['contrat', 'fiscal'] };
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  expect(await screen.findByText('2 autre(s) sujet(s) de mémoire gardé(s) : cet enregistrement ne touche que la mémoire générale.')).toBeTruthy();
});

it('ouvre un fil de l’agent central dans un volet imbriqué, avec son dossier, puis revient au chat principal', async () => {
  const data = state();
  data.central = true;
  data.decisions = [];
  data.dossiers = [{ path: PROJECT, selected: true }];
  data.projectIds = { [PROJECT]: 'dupont' };
  calls.state = data;
  calls.agentSession = 'agent-1';
  render(<Harness sessionId="agent-1" project={CENTRAL} />);
  fireEvent.click(await screen.findByRole('button', { name: /Rédiger la note de synthèse/ }));
  const nested = await screen.findByRole('region', { name: 'Fil Rédiger la note de synthèse' });
  expect(nested.querySelector(`[data-testid="main ${PROJECT}"]`)?.textContent).toBe('s1');
  expect(nested.textContent).toContain('Dupont');
  expect(screen.getByTestId('location').textContent).toBe('/');
  fireEvent.click(screen.getByRole('button', { name: 'Revenir à l’agent central' }));
  expect(screen.queryByRole('region', { name: 'Fil Rédiger la note de synthèse' })).toBeNull();
  vi.mocked(openInEditor).mockClear();
  fireEvent.click(screen.getByRole('button', { name: 'Note Dupont' }));
  expect(await screen.findByRole('region', { name: 'Fil Rédiger la note de synthèse' })).toBeTruthy();
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });
  expect(openInEditor).toHaveBeenCalledWith(`${PROJECT}/note.docx`);
});

it('donne au fil ouvert l’identifiant de son dossier dès que l’état de l’agent central l’apporte', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    const data = state();
    data.central = true;
    data.decisions = [];
    data.dossiers = [{ path: PROJECT, selected: true }];
    calls.state = data;
    calls.agentSession = 'agent-1';
    render(<Harness sessionId="agent-1" project={CENTRAL} />);
    fireEvent.click(await screen.findByRole('button', { name: /Rédiger la note de synthèse/ }));
    const nested = await screen.findByRole('region', { name: 'Fil Rédiger la note de synthèse' });
    expect(nested.querySelector(`[data-testid="main ${PROJECT}"]`)?.getAttribute('data-project-id')).toBe('');
    calls.state = { ...data, projectIds: { [`${PROJECT}/`]: 'dupont' } };
    await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
    expect(screen.getByRole('region', { name: 'Fil Rédiger la note de synthèse' }).querySelector(`[data-testid="main ${PROJECT}"]`)?.getAttribute('data-project-id')).toBe('dupont');
  } finally {
    vi.useRealTimers();
  }
});

it('range les fils de l’agent central par dossier et coche les dossiers qu’il peut utiliser', async () => {
  const central = CENTRAL;
  const exemple = '/dossiers/Societe Exemple';
  const data = state();
  data.central = true;
  data.decisions = [];
  data.settings.folders = [PROJECT];
  data.dossiers = [{ path: PROJECT, selected: true }, { path: exemple, selected: false }];
  data.threads = [thread, { ...thread, id: 'f2', title: 'Analyser le contrat', projectPath: exemple, sessionId: 's2' }];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={central} projectId="central" /></MemoryRouter>);
  const dupont = await screen.findByRole('region', { name: 'Dossier Dupont' });
  expect(dupont.textContent).toContain('Rédiger la note de synthèse');
  expect(screen.getByRole('region', { name: 'Dossier Societe Exemple' }).textContent).toContain('Analyser le contrat');
  fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }));
  fireEvent.click(await screen.findByRole('tab', { name: 'Dossiers actifs' }));
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Societe Exemple' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: central, folders: [PROJECT, exemple] }, method: 'PUT' });
});

it('range les dossiers actifs de l’agent central en haut de leur onglet', async () => {
  const exemple = '/dossiers/Societe Exemple';
  const data = state();
  data.central = true;
  data.decisions = [];
  data.settings.folders = [exemple];
  data.dossiers = [{ path: PROJECT, selected: false }, { path: exemple, selected: true }];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={CENTRAL} projectId="central" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  fireEvent.click(await screen.findByRole('tab', { name: 'Dossiers actifs' }));
  const labels = screen.getAllByRole('checkbox').map((box) => box.closest('label')?.textContent);
  expect(labels).toEqual(['Societe Exemple', 'Dupont']);
});

it('déplace le brain de l’agent central vers le dossier choisi et y rouvre sa session', async () => {
  const data = state();
  data.central = true;
  data.decisions = [];
  calls.state = data;
  const assign = vi.fn();
  vi.stubGlobal('location', { ...window.location, assign });
  render(<MemoryRouter><AgentPanel projectPath={CENTRAL} projectId="central" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  fireEvent.click(await screen.findByRole('tab', { name: 'Brain' }));
  const input = await screen.findByRole('textbox', { name: 'Emplacement du brain' });
  expect((input as HTMLInputElement).value).toBe(CENTRAL);
  fireEvent.change(input, { target: { value: '/Users/exemple/Brain' } });
  fireEvent.click(screen.getByRole('button', { name: 'Déplacer' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/central/brain', body: { path: '/Users/exemple/Brain' }, method: 'PUT' });
  expect(assign).toHaveBeenCalled();
});

it('règle le dream de l’agent central dans un onglet des paramètres et le lance à la demande', async () => {
  const data = state();
  data.central = true;
  data.decisions = [];
  data.dream = { running: false, lastRunAt: '2026-01-05T02:00:00Z', lastResult: 'Dossier Dupont : feuille de route à jour.', lastError: null };
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={CENTRAL} projectId="central" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  fireEvent.click(await screen.findByRole('tab', { name: 'Dream' }));
  expect(screen.getByText('Dossier Dupont : feuille de route à jour.')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Activer le dream' }));
  const cron = screen.getByRole('textbox', { name: /Cron/ });
  fireEvent.change(cron, { target: { value: '0 4 * * *' } });
  fireEvent.blur(cron);
  fireEvent.click(screen.getByRole('button', { name: 'Lancer maintenant' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: CENTRAL, dream: { enabled: true } }, method: 'PUT' });
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: CENTRAL, dream: { cron: '0 4 * * *' } }, method: 'PUT' });
  expect(calls.list.some((call) => call.url.endsWith('/dream'))).toBe(true);
});

it('liste les dossiers de l’agent central dans le contexte, en ajoute un et modifie leur About, leurs goals et leur Timeline', async () => {
  const exemple = '/dossiers/Societe Exemple';
  const data = state();
  data.central = true;
  data.decisions = [];
  data.settings.folders = [PROJECT];
  data.dossiers = [{ path: PROJECT, selected: true }, { path: exemple, selected: false }];
  calls.state = data;
  calls.pair = {
    folder: PROJECT, name: 'Dupont', about: '# Dupont\n', error: null, goals: [{ name: 'appel', goal: '# Appel\n', memory: '', archive: '' }], paths: { about: '/brain/projects/Dupont/About.md', roadmap: '/brain/projects/Dupont/Timeline.json', goals: '/brain/projects/Dupont/goals' },
    roadmap: { synthese: { parties: { etat: 'valide' }, okf: { etat: 'à exécuter : 2 manque(s)' } }, suivis: { 'appel-suivi.json': { echeances: { audience: { intitule: 'Audience de plaidoirie', kind: 'hearing', date: '2026-12-01' } } } } },
  };
  render(<MemoryRouter><AgentPanel projectPath={CENTRAL} projectId="central" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Contexte' }));
  const dossiers = await screen.findByRole('region', { name: 'Dossiers' });
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter un dossier' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Dossier à ajouter' }), { target: { value: exemple } });
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter le dossier' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: CENTRAL, folders: [PROJECT, exemple] }, method: 'PUT' });
  fireEvent.click(dossiers.querySelector(`[data-case="${PROJECT}"] button`)!);
  fireEvent.click(await screen.findByRole('button', { name: 'About' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'About.md de Dupont' }), { target: { value: '# Dupont\n\nStatut : en cours\n' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/case/about', body: { project: CENTRAL, folder: PROJECT, text: '# Dupont\n\nStatut : en cours\n' }, method: 'PUT' });
  fireEvent.click(screen.getByRole('button', { name: 'Goals' }));
  fireEvent.click(screen.getByRole('button', { name: 'Memory.md de appel' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Memory.md de appel' }), { target: { value: 'Contester la signification.\n' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/case/goal', body: { project: CENTRAL, folder: PROJECT, goal: 'appel', file: 'Memory.md', text: 'Contester la signification.\n' }, method: 'PUT' });
  fireEvent.click(screen.getByRole('button', { name: 'Goals' }));
  fireEvent.click(screen.getByRole('button', { name: 'Timeline' }));
  expect(screen.getByRole('list', { name: 'Synthèse' }).textContent).toContain('Index : à exécuter : 2 manque(s)');
  fireEvent.change(screen.getByRole('textbox', { name: 'Intitulé de audience' }), { target: { value: 'Audience de renvoi' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Nouvelle ligne' }), { target: { value: 'Dépôt des conclusions' } });
  fireEvent.change(screen.getByLabelText('Date de la nouvelle ligne'), { target: { value: '2026-11-30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter la ligne' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  await act(async () => undefined);
  const saved = calls.list.find((call) => call.url.endsWith('/case/roadmap'))!.body as { roadmap: { suivis: Record<string, { echeances: Record<string, unknown> }> } };
  expect(saved.roadmap.suivis['appel-suivi.json'].echeances).toEqual({
    audience: { intitule: 'Audience de renvoi', kind: 'hearing', date: '2026-12-01' },
    'dépôt des conclusions': { intitule: 'Dépôt des conclusions', kind: 'filing', date: '2026-11-30' },
  });
});

it('montre le titre d’une routine et, au clic, son explication, sa répétition et l’artéfact créé', async () => {
  const data = state();
  const at = '2026-01-05T08:00:00Z';
  data.artifacts = [{ url: 'piecemaker://artifact/veille-1', title: 'Veille du lundi', updated_at: at }];
  data.threads = [{ ...thread, id: 'f2', title: 'Veille jurisprudence', replies: [{ at, text: 'Fait.', outputs: [{ kind: 'artifact', ref: 'piecemaker://artifact/veille-1', title: 'Veille du lundi' }] }] }];
  data.schedules = [{ id: 's3', kind: 'cron', text: '', at: null, nextRunAt: at, cron: '0 8 * * 1', thread: { title: 'Veille jurisprudence', instructions: 'Relever les arrêts récents.', provider: 'claude' }, lastFiredAt: null }];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Tâches planifiées' }));
  const title = await screen.findByRole('button', { name: 'Veille jurisprudence' });
  expect(screen.queryByText('Relever les arrêts récents.', { exact: false })).toBeNull();
  fireEvent.click(title);
  expect(title.getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByText(/Relever les arrêts récents\./)).toBeTruthy();
  expect(screen.getByText('Chaque lundi à 08 h 00')).toBeTruthy();
  const card = screen.getByRole('button', { name: 'Ouvrir l’artéfact : Veille du lundi' });
  fireEvent.click(card);
  expect(await screen.findByRole('dialog', { name: 'Veille du lundi' })).toBeTruthy();
});

it('range les tâches arrêtées en Inactif et ne les supprime qu’après confirmation', async () => {
  const data = state();
  data.schedules = [
    { id: 's4', kind: 'cron', text: '', at: null, nextRunAt: '2026-01-05T08:00:00Z', cron: '0 8 * * *', thread: { title: 'Routine active' }, lastFiredAt: null },
    { id: 's5', kind: 'cron', text: '', at: null, nextRunAt: null, cron: '0 8 * * *', thread: { title: 'Routine arrêtée' }, lastFiredAt: null, stoppedAt: '2026-01-04T08:00:00Z' },
  ];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Tâches planifiées' }));
  const inactive = (await screen.findByText('Inactif')).closest('section')!;
  expect(inactive.textContent).toContain('Routine arrêtée');
  expect(inactive.textContent).not.toContain('Routine active');
  fireEvent.click(screen.getByRole('button', { name: /Routine arrêtée/ }));
  expect(screen.queryByRole('button', { name: 'Arrêter : Routine arrêtée' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Supprimer : Routine arrêtée' }));
  expect(calls.list.some((call) => call.url.endsWith('/schedule/delete'))).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }));
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/schedule/delete', body: { project: PROJECT, kind: 'cron', id: 's5' }, method: undefined });
});

it('montre les aperçus des artefacts avant les fils et ouvre celui qu’on choisit', async () => {
  const url = 'piecemaker://artifact/rapport-fictif';
  calls.state = { ...state(), artifacts: [{ url, title: 'Rapport fictif' }] };
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  const cards = await screen.findByRole('region', { name: 'Artéfacts' });
  const threadGroup = screen.getByRole('button', { name: /À traiter/ });
  expect(cards.compareDocumentPosition(threadGroup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(within(cards).getByRole('button', { name: 'Rapport fictif' }));
  expect(screen.getByRole('dialog', { name: 'Rapport fictif' })).toBeTruthy();
});

it('ouvre le document Word à gauche et la session de publication à droite depuis Contexte', async () => {
  const id = 'rapport-fictif';
  const url = `piecemaker://artifact/${id}`;
  calls.state = {
    ...state(),
    artifacts: [{ url, title: 'Rapport fictif' }],
    deliverables: [{ id: 'livrable-fictif', kind: 'artifact', ref: url, threadId: thread.id }],
  };
  vi.stubGlobal('fetch', vi.fn(async (input: string) => {
    const pathname = new URL(input, 'http://localhost').pathname;
    if (pathname.endsWith('/creator')) return Response.json({ sessionId: 'fil-createur' });
    if (pathname.endsWith(`/artifacts/${id}`)) {
      return Response.json({ id, url, format: 'docx', title: 'Rapport fictif', document_path: 'Artifacts/rapport-fictif.docx' });
    }
    return new Response(null, { status: 404 });
  }));
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Contexte' }));
  fireEvent.click(await screen.findByRole('button', { name: /Rapport fictif/ }));
  const workspace = screen.getByRole('dialog', { name: 'Rapport fictif' });
  await within(workspace).findByText('Éditeur Word de Artifacts/rapport-fictif.docx');
  await within(within(workspace).getByRole('complementary', { name: 'Session de création' })).findByText('Session fil-createur');
  fireEvent.click(within(workspace).getByRole('button', { name: 'Fermer l’artefact' }));
  expect(screen.queryByRole('dialog', { name: 'Rapport fictif' })).toBeNull();
});

it('règle le fournisseur par défaut des fils, qui suit le chat principal tant qu’on ne le change pas', async () => {
  const data = state();
  data.central = true;
  data.decisions = [];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={CENTRAL} projectId="central" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Paramètres' }));
  const select = await screen.findByRole('combobox', { name: 'Fournisseur par défaut' });
  expect((select as HTMLSelectElement).value).toBe('chat');
  expect(screen.getByRole('option', { name: 'Comme le chat principal' })).toBeTruthy();
  fireEvent.change(select, { target: { value: 'claude' } });
  await act(async () => undefined);
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/settings', body: { project: CENTRAL, defaultProvider: 'claude' }, method: 'PUT' });
});

it('range les fils de l’onglet Fils en accordéons ouverts, « En attente de votre part » en premier', async () => {
  const data = state();
  data.threads = [
    { ...thread, id: 'f-attente', title: 'Relire le bail', state: 'review_ready', sessionId: 's-attente' },
    { ...thread, id: 'f-cours', title: 'Rédiger la note', state: 'working' },
    { ...thread, id: 'f-termine', title: 'Classer les pièces', state: 'done', sessionId: 's-termine' },
    { ...thread, id: 'f-echec', title: 'Vérifier la date', state: 'failed', sessionId: 's-echec' },
  ];
  calls.state = data;
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  await screen.findByText('Relire le bail');
  const groups = [...document.querySelectorAll('[data-session-state]')];
  expect(groups.map((group) => group.getAttribute('data-session-state'))).toEqual(['attention', 'running', 'done', 'failed']);
  expect(groups[0].textContent).toContain('Relire le bail');
  expect(groups[1].textContent).toContain('Rédiger la note');
  groups.forEach((group) => expect(group.querySelector('button')?.getAttribute('aria-expanded')).toBe('true'));
  fireEvent.click(groups[1].querySelector('button')!);
  expect(groups[1].querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByText('Rédiger la note')).toBeNull();
  expect(screen.getByText('Classer les pièces')).toBeTruthy();
});

it.each(['recherche', 'filtre'])('affiche un fil dans un groupe replié avec le critère %s', async (criterion) => {
  calls.state = { ...state(), decisions: [], threads: [
    thread,
    { ...thread, id: 'f2', title: 'Classer les pièces', state: 'done' },
  ] };
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  await screen.findByText(thread.title);
  const group = screen.getByRole('region', { name: 'sessionGroups.running' });
  fireEvent.click(within(group).getByRole('button', { name: /sessionGroups.running/ }));
  expect(screen.queryByText(thread.title)).toBeNull();

  if (criterion === 'recherche') {
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher un fil' }), { target: { value: 'synthèse' } });
  } else {
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'En cours' }));
  }
  expect(screen.getByText(thread.title)).toBeTruthy();
  expect(screen.queryByText('Classer les pièces')).toBeNull();

  if (criterion === 'recherche') {
    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher un fil' }), { target: { value: 'sans résultat' } });
    expect(screen.getByText('Aucun fil ne correspond.')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher un fil' }), { target: { value: '' } });
  } else {
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Tous les états' }));
  }
  expect(screen.queryByText(thread.title)).toBeNull();
  expect(screen.getByText('Classer les pièces')).toBeTruthy();
});

it('valide un livrable sans fil et affiche son état après relecture', async () => {
  calls.state = { ...state(), deliverables: [{ id: 'livrable-fictif', kind: 'document', ref: 'note-fictive.docx', title: 'Note fictive', state: 'brouillon', threadId: null, updatedAt: '2026-01-01T00:00:00Z' }] };
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('tab', { name: 'Contexte' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Valider' }));
  await screen.findByText('Validé');
  expect(calls.list).toContainEqual({ url: '/api/piecemaker/orchestrateur/deliverable', body: { project: PROJECT, id: 'livrable-fictif', state: 'valide' }, method: 'PUT' });
});

it('affiche la liste de progression d’un fil une seule fois, et un fil sans liste reste lisible', async () => {
  calls.state = { ...state(), threads: [
    { ...thread, id: 'f-liste', title: 'Préparer le bordereau', checklist: { text: 'Bordereau\n✓ Pièces classées\n✱ Pièce 2 à vérifier', at: '2026-01-01T11:00:00Z' } },
    { ...thread, id: 'f-sans-liste', title: 'Relire le bail', state: 'review_ready' },
  ] };
  render(<MemoryRouter><AgentPanel projectPath={PROJECT} projectId="projet-fictif" /></MemoryRouter>);
  await screen.findByText('Préparer le bordereau');
  const lists = document.querySelectorAll('[data-checklist]');
  expect(lists).toHaveLength(1);
  expect(lists[0].getAttribute('data-checklist')).toBe('f-liste');
  expect(lists[0].textContent).toBe('Bordereau\n✓ Pièces classées\n✱ Pièce 2 à vérifier');
  expect(screen.getByText('Relire le bail')).toBeTruthy();
});
