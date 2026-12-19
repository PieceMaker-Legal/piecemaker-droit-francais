import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classificationApi, etapesApi, knowledgeApi } from '../api.js';
import { mount, unmount } from '../client.js';
import { okfApi } from '../okf.js';
import { mountGraph } from '../okf-graph.js';
import { mountIndexAnalysis } from '../index-analysis.js';

vi.mock('../index-analysis.js', () => ({ mountIndexAnalysis: vi.fn(async () => vi.fn()) }));
vi.mock('../okf-graph.js', () => ({ mountGraph: vi.fn() }));
import type { KnowledgeSnapshot } from '../types.js';

let dom: JSDOM;
let container: HTMLElement;
const graph: KnowledgeSnapshot = {
  projectId: 'dossier-exemple',
  nodes: [{ projectId: 'dossier-exemple', id: 'entity:CLIENT_SAS_01', kind: 'company', label: 'Société Exemple SAS', aliases: [], data: { code: 'CLIENT_SAS_01', partySide: 'client' }, date: null, createdAt: '', updatedAt: '' }],
  mappings: [{ projectId: 'dossier-exemple', nodeId: 'entity:CLIENT_SAS_01', real: 'Société Exemple SAS', masked: 'CLIENT_SAS_01', data: {} }],
  links: [],
  citations: [],
};

beforeEach(() => {
  dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:5173' });
  dom.window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal('window', dom.window);
  vi.stubGlobal('document', dom.window.document);
  vi.stubGlobal('CustomEvent', dom.window.CustomEvent);
  vi.spyOn(knowledgeApi, 'graph').mockResolvedValue(graph);
  vi.spyOn(knowledgeApi, 'scanJob').mockResolvedValue({ job: null });
  vi.spyOn(okfApi, 'read').mockResolvedValue({ types: [], typesGraphe: [], fiches: [] });
  vi.spyOn(etapesApi, 'read').mockResolvedValue({});
  container = dom.window.document.getElementById('root')!;
});

afterEach(() => { unmount(container); dom.window.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Case index', () => {
  it('filtre les pièces dans le même index IDE sans changer la préférence du dossier', async () => {
    vi.mocked(mountIndexAnalysis).mockClear();
    vi.stubGlobal('localStorage', dom.window.localStorage);
    const preference = '1';
    localStorage.setItem('pmd-index-chronologie', preference);
    container.dataset.ideDossier = 'index';
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => undefined, rpc: vi.fn(), openFileInEditor: vi.fn() } as never);
    await vi.waitFor(() => expect(mountIndexAnalysis).toHaveBeenCalledOnce());
    const chronology = vi.mocked(mountIndexAnalysis).mock.calls[0][3]!;
    const toggle = () => container.querySelector<HTMLButtonElement>('[data-action="index-chronology"]')!;
    expect(chronology.active()).toBe(false);
    toggle().click();
    expect(chronology.active()).toBe(true);
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    toggle().click();
    expect(chronology.active()).toBe(false);
    expect(mountIndexAnalysis).toHaveBeenCalledOnce();
    expect(localStorage.getItem('pmd-index-chronologie')).toBe(preference);
  });

  it('affiche la revue de l’Index dans l’onglet même, sans tableau à part ni fenêtre', async () => {
    vi.mocked(mountIndexAnalysis).mockClear();
    const shown = vi.fn();
    dom.window.addEventListener('piecemaker:tabular-review-show', shown);
    (dom.window as unknown as Record<string, unknown>).__piecemakerDossierView = 'chronology';
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => undefined, rpc: vi.fn(), openFileInEditor: vi.fn() } as never);
    await vi.waitFor(() => expect(mountIndexAnalysis).toHaveBeenCalledOnce());
    const host = vi.mocked(mountIndexAnalysis).mock.calls[0][0];
    expect(container.contains(host)).toBe(true);
    expect(host.closest('[data-content]')).not.toBeNull();
    expect(vi.mocked(mountIndexAnalysis).mock.calls[0][1]).toEqual(expect.objectContaining({ context: expect.objectContaining({ project: { name: graph.projectId, path: '/dossier-exemple' } }) }));
    expect(container.querySelector('.pmd-modal, .pmd-chronology-table, [data-action="index-analysis"]')).toBeNull();
    expect(shown).not.toHaveBeenCalled();
    container.querySelector<HTMLButtonElement>('[data-tab="general"]')!.click();
    container.querySelector<HTMLButtonElement>('[data-tab="chronology"]')!.click();
    expect(container.contains(host)).toBe(true);
    expect(mountIndexAnalysis).toHaveBeenCalledOnce();
  });

  it('bascule l’Index en mode chronologie et prévient la revue', async () => {
    vi.mocked(mountIndexAnalysis).mockClear();
    vi.stubGlobal('localStorage', dom.window.localStorage);
    (dom.window as unknown as Record<string, unknown>).__piecemakerDossierView = 'chronology';
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => undefined, rpc: vi.fn(), openFileInEditor: vi.fn() } as never);
    await vi.waitFor(() => expect(mountIndexAnalysis).toHaveBeenCalledOnce());
    const chronology = vi.mocked(mountIndexAnalysis).mock.calls[0][3]!;
    const changed = vi.fn();
    chronology.subscribe(changed);
    expect(chronology.active()).toBe(false);
    container.querySelector<HTMLButtonElement>('[data-action="index-chronology"]')!.click();
    expect(chronology.active()).toBe(true);
    expect(changed).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-action="index-chronology"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem('pmd-index-chronologie')).toBe('1');
    expect(mountIndexAnalysis).toHaveBeenCalledOnce();
  });

  it('ouvre l’Index quand pm demande l’analyse de l’Index', async () => {
    vi.mocked(mountIndexAnalysis).mockClear();
    const focus: unknown[] = [];
    dom.window.addEventListener('piecemaker:panel-focus', (event) => focus.push((event as CustomEvent).detail.view));
    (dom.window as unknown as Record<string, unknown>).__piecemakerDossierView = 'index-analysis';
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => undefined, rpc: vi.fn(), openFileInEditor: vi.fn() } as never);
    await vi.waitFor(() => expect(mountIndexAnalysis).toHaveBeenCalledOnce());
    expect(focus).toContain('chronology');
    expect(container.querySelector('.pmd-modal')).toBeNull();
  });

  it('ouvre l’Index sans lancer de vérification OKF', async () => {
    vi.stubGlobal('localStorage', dom.window.localStorage);
    const fetchMock = vi.fn(async (_url: string) => ({ ok: true, status: 200, headers: new Headers(), json: async () => ({ folders: [] }) }));
    vi.stubGlobal('fetch', fetchMock);
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => {}, openFileInEditor: vi.fn() });
    container.querySelector<HTMLButtonElement>('[data-tab="chronology"]')!.click();
    await vi.waitFor(() => expect(okfApi.read).toHaveBeenCalledWith(graph.projectId));
    expect(fetchMock.mock.calls.some(([url]) => url.startsWith('/api/piecemaker/okf/verify'))).toBe(false);
  });
});

describe('Graphe', () => {
  it('repeint le graphe quand la préférence Prémisses change et la retrouve au montage suivant', async () => {
    vi.stubGlobal('localStorage', dom.window.localStorage);
    const index = {
      types: ['Pièces', 'Premise'],
      typesGraphe: ['Pièces'],
      fiches: [{ id: '/contrat.md', type: 'Pièces', title: 'Contrat', description: '', resource: 'Contrat.pdf', date: '', relations: [] }],
    };
    vi.mocked(okfApi.read).mockResolvedValue(index);
    const destroy = vi.fn();
    vi.mocked(mountGraph).mockClear().mockResolvedValue({ center: vi.fn(), destroy, select: vi.fn() });
    const openGraph = () => {
      mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => {}, openFileInEditor: vi.fn() });
      container.querySelector<HTMLButtonElement>('[data-tab="graph"]')!.click();
    };
    const toggle = () => container.querySelector<HTMLButtonElement>('[data-action="okf-premises"]')!;
    const expectPaint = (showPremises: boolean) => {
      const lastPaint = vi.mocked(mountGraph).mock.lastCall;
      expect(lastPaint?.[2]).toBe(showPremises);
      expect(lastPaint?.[0] === container.querySelector('[data-okf-graph]')).toBe(true);
      expect(toggle()?.getAttribute('aria-pressed')).toBe(String(showPremises));
    };

    openGraph();
    await vi.waitFor(() => expectPaint(true));
    toggle().focus();
    toggle().click();
    expectPaint(false);
    expect(destroy).toHaveBeenCalled();
    expect(dom.window.document.activeElement).toBe(toggle());
    expect(localStorage.getItem('pmd-okf-premises')).toBe('0');

    unmount(container);
    openGraph();
    await vi.waitFor(() => expectPaint(false));
    toggle().click();
    expectPaint(true);
    expect(localStorage.getItem('pmd-okf-premises')).toBe('1');
  });
});

describe('Liens des légendes', () => {
  it.each([
    ['chronology', 'edit-tree', '[data-tree-name]'],
    ['graph', 'edit-tree', '[data-tree-name]'],
  ])('ouvre directement l’éditeur depuis %s', async (tab, action, field) => {
    vi.spyOn(classificationApi, 'read').mockResolvedValue({ folders: [{ name: 'Documents', explanation: 'Documents du dossier', type: 'Pièces' }] });
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => {}, openFileInEditor: vi.fn() });
    container.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`)!.click();
    const selector = `.pmd-okf-legend a[data-action="${action}"]`;
    await vi.waitFor(() => expect(container.querySelector(selector)).not.toBeNull());
    container.querySelector<HTMLAnchorElement>(selector)!.click();
    await vi.waitFor(() => expect(container.querySelector(field)).not.toBeNull());
  });
});

describe('Index : classement', () => {
  const documents = [
    { id: 'ten', label: 'Écrit 10.pdf', date: '2024-02-01', data: { path: '/dossier-exemple/10 Archives/Écrit 10.pdf' } },
    { id: 'two', label: 'ecrit 2.pdf', date: '2024-12-01', data: { path: '/dossier-exemple/2 Contrats/ecrit 2.pdf' } },
    { id: 'missing', label: 'Annexe.pdf', date: null, data: { path: '/dossier-exemple/Annexe.pdf' } },
  ];

  async function openIndex() {
    (dom.window as unknown as Record<string, unknown>).__piecemakerDossierView = 'chronology';
    vi.spyOn(knowledgeApi, 'graph').mockResolvedValue({ ...graph, nodes: documents.map((node) => ({ projectId: graph.projectId, kind: 'document', aliases: [], createdAt: '', updatedAt: '', ...node })) } as KnowledgeSnapshot);
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => {}, openFileInEditor: vi.fn() });
    await vi.waitFor(() => expect(container.querySelector('[data-index-analysis]')).not.toBeNull());
  }

  it('edits the shared classification through authenticated RPC and retains entries after a save error', async () => {
    vi.stubGlobal('localStorage', dom.window.localStorage);
    localStorage.setItem('auth-token', 'test-token');
    const folders = [{ name: 'Contrats', explanation: 'Les accords' }];
    let rejectSave = true;
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const failed = init.method === 'PUT' && rejectSave;
      return { ok: !failed, status: failed ? 400 : 200, headers: new Headers(), json: async () => failed ? { error: 'Nom de dossier invalide' } : { folders } };
    });
    vi.stubGlobal('fetch', fetchMock);
    await openIndex();
    container.querySelector<HTMLAnchorElement>('.pmd-okf-legend a[data-action="edit-tree"]')!.click();
    await vi.waitFor(() => expect(container.querySelector('[data-tree-name]')).not.toBeNull());
    const firstName = container.querySelector<HTMLInputElement>('[data-tree-name]')!;
    firstName.value = 'Contrats/Signés';
    container.querySelector<HTMLButtonElement>('[data-tree-add]')!.click();
    const names = container.querySelectorAll<HTMLInputElement>('[data-tree-name]');
    names[1].value = 'Courriers';
    container.querySelectorAll<HTMLInputElement>('[data-tree-explanation]')[1].value = 'Les échanges';
    container.querySelector<HTMLButtonElement>('[data-tree-add]')!.click();
    container.querySelector<HTMLButtonElement>('[data-tree-remove="2"]')!.click();
    const submit = () => container.querySelector('form[data-tree-form]')!.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    submit();
    await vi.waitFor(() => expect(container.querySelector('[data-tree-error]')!.textContent).toContain('Nom de dossier invalide'));
    expect(container.querySelector<HTMLInputElement>('[data-tree-name]')!.value).toBe('Contrats/Signés');
    rejectSave = false;
    submit();
    await vi.waitFor(() => expect(container.querySelector('.pmd-modal')).toBeNull());
    const [url, init] = fetchMock.mock.calls.findLast(([, request]) => request?.method === 'PUT')!;
    expect(url).toBe('/api/plugins/piecemaker-tabular-review/rpc/classification');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-token' });
    expect(JSON.parse(init.body as string)).toEqual({ project: '/dossier-exemple', folders: [{ name: 'Contrats/Signés', explanation: 'Les accords' }, { name: 'Courriers', explanation: 'Les échanges' }] });
    expect(fetchMock.mock.calls.map(([address]) => address)).toContain('/api/plugins/piecemaker-tabular-review/rpc/classification?project=%2Fdossier-exemple');
    container.querySelector<HTMLAnchorElement>('.pmd-okf-legend a[data-action="edit-tree"]')!.click();
    await vi.waitFor(() => expect(container.querySelector('[data-tree-name]')).not.toBeNull());
    const calls = fetchMock.mock.calls.length;
    container.querySelector<HTMLButtonElement>('.pmd-modal [data-close]')!.click();
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });

  it('indents loaded subfolders and saves the full path of an added one', async () => {
    vi.stubGlobal('localStorage', dom.window.localStorage);
    const folders = [{ name: 'Contrats/Signés', explanation: 'Signés' }, { name: 'Courriers', explanation: '' }, { name: 'Contrats', explanation: 'Accords' }];
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, headers: new Headers(), json: async () => ({ folders }) }));
    vi.stubGlobal('fetch', fetchMock);
    await openIndex();
    container.querySelector<HTMLAnchorElement>('.pmd-okf-legend a[data-action="edit-tree"]')!.click();
    await vi.waitFor(() => expect(container.querySelector('[data-tree-name]')).not.toBeNull());
    const rows = () => Array.from(container.querySelectorAll<HTMLElement>('[data-tree-row]'));
    expect(rows().map((row) => row.querySelector<HTMLInputElement>('[data-tree-name]')!.value)).toEqual(['Courriers', 'Contrats', 'Signés']);
    expect(rows().map((row) => row.querySelector<HTMLInputElement>('[data-tree-name]')!.style.marginLeft)).toEqual(['0px', '0px', '24px']);
    container.querySelector<HTMLButtonElement>('[data-tree-add-child="1"]')!.click();
    expect(rows()[3].querySelector<HTMLInputElement>('[data-tree-name]')!.style.marginLeft).toBe('24px');
    rows()[3].querySelector<HTMLInputElement>('[data-tree-name]')!.value = 'Résiliés';
    container.querySelector('form[data-tree-form]')!.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(container.querySelector('.pmd-modal')).toBeNull());
    const init = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).findLast(([, request]) => request?.method === 'PUT')![1];
    expect((JSON.parse(init.body as string) as { folders: { name: string }[] }).folders.map((folder) => folder.name))
      .toEqual(['Courriers', 'Contrats', 'Contrats/Signés', 'Contrats/Résiliés']);
  });
});

describe('Dossier edit action', () => {
  it.each(['profile', 'mapping'])('opens the viewer from the %s menu', async (source) => {
    const openFileInEditor = vi.fn();
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => {}, openFileInEditor });
    await vi.waitFor(() => expect(container.querySelector('[data-edit-node]')).not.toBeNull());
    if (source === 'mapping') { (window as Window & { __piecemakerMappingShow?: string }).__piecemakerMappingShow = '/dossier-exemple'; window.dispatchEvent(new window.Event('piecemaker:mapping-show')); }
    const scope = source === 'mapping' ? container.querySelector('.pmd-mapping-dialog')! : container;
    scope.querySelector<HTMLElement>('[data-edit-node]')!.click();
    expect(openFileInEditor).toHaveBeenCalledExactlyOnceWith('piecemaker://identity/open/Soci%C3%A9t%C3%A9%20Exemple%20SAS');
    expect(container.querySelector('.pmd-modal')).toBeNull();
  });

  it('publishes the anonymization state and opens the mapping on request', async () => {
    const states: Array<{ anonymized: boolean; project: string }> = [];
    const listen = (event: Event) => states.push((event as CustomEvent).detail);
    window.addEventListener('piecemaker:anonymization-state', listen);
    mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => {}, openFileInEditor: vi.fn() });
    await vi.waitFor(() => expect(container.querySelector('[data-edit-node]')).not.toBeNull());
    window.removeEventListener('piecemaker:anonymization-state', listen);
    expect(states.at(-1)?.project).toBe('/dossier-exemple');
    (window as Window & { __piecemakerMappingShow?: string }).__piecemakerMappingShow = '/dossier-exemple';
    window.dispatchEvent(new window.Event('piecemaker:mapping-show'));
    expect(container.querySelector('.pmd-mapping-dialog')).not.toBeNull();
  });
});

it('empile les parties dans le volet étroit et permet le clic et le dépôt', async () => {
  const thirdParty = { ...graph.nodes[0], id: 'entity:TIERS_01', label: 'Société Gamma', data: { code: 'TIERS_01' } };
  vi.mocked(knowledgeApi.graph).mockResolvedValue({ ...graph, nodes: [...graph.nodes, thirdParty] });
  container.style.width = '310px';
  container.parentElement!.dataset.tab = 'fiche';
  container.dataset.ideDossier = 'parties';
  const openFileInEditor = vi.fn();
  const update = vi.spyOn(knowledgeApi, 'update').mockResolvedValue(graph);
  mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => undefined, openFileInEditor });
  const card = () => container.querySelector<HTMLElement>('.pmd-profile-card[draggable=true]')!;
  await vi.waitFor(() => expect(card()).toBeTruthy());
  expect(dom.window.getComputedStyle(container.querySelector('.pmd-party-columns')!).flexDirection).toBe('column');
  const click = (selector: string) => container.querySelector<HTMLElement>(selector)!.click();
  click('[data-party-picker="adversaire"] span');
  expect(container.querySelector('.pmd-party-picker')).not.toBeNull();
  click('[data-party-kind="person"]');
  expect(container.querySelector<HTMLSelectElement>('[name="partySide"]')?.value).toBe('adversaire');
  click('[data-node-form] [data-close]');
  click('[data-node-menu]');
  click('[data-edit-node] span');
  expect(openFileInEditor).not.toHaveBeenCalled();
  expect(container.querySelector<HTMLInputElement>('[data-node-form] [name="label"]')?.value).toBe(graph.nodes[0].label);
  click('[data-node-form] [data-close]');
  click('[data-node-menu]');
  click('[data-delete-node]');
  expect(container.querySelector('[data-delete-scope]')).not.toBeNull();
  click('.pmd-modal [data-close]');
  expect(update).not.toHaveBeenCalled();
  const toggle = container.querySelector<HTMLButtonElement>('.pmd-tiers-toggle')!;
  toggle.click();
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(dom.window.getComputedStyle(toggle).flexDirection).toBe('row');
  expect(dom.window.getComputedStyle(toggle.querySelector('.pmd-tiers-label')!).display).toBe('block');
  card().querySelector<HTMLElement>('.pmd-card-title')!.click();
  expect(openFileInEditor).toHaveBeenCalledWith('piecemaker://identity/open/' + encodeURIComponent(graph.nodes[0].label));
  card().dispatchEvent(new dom.window.Event('dragstart', { bubbles: true }));
  const target = container.querySelector<HTMLElement>('[data-party-drop="adversaire"]')!;
  target.dispatchEvent(new dom.window.Event('dragover', { bubbles: true }));
  expect(target.dataset.dropActive).toBe('true');
  target.dispatchEvent(new dom.window.Event('drop', { bubbles: true }));
  await vi.waitFor(() => expect(update).toHaveBeenCalledOnce());
});

it('résume les parties dans l’explorateur IDE et ouvre la fiche sur place', async () => {
  container.dataset.ideFiles = 'true';
  container.dataset.ideDossier = 'parties';
  const company = { ...graph.nodes[0], data: { ...graph.nodes[0].data, legalForm: 'SAS', capital: '5000 €' } };
  vi.mocked(knowledgeApi.graph).mockResolvedValue({ ...graph, nodes: [company] });
  const openFileInEditor = vi.fn();
  mount(container, { context: { theme: 'light', project: { name: graph.projectId, path: '/dossier-exemple' }, session: null }, onContextChange: () => () => undefined, openFileInEditor });
  const entry = await vi.waitFor(() => {
    const card = container.querySelector<HTMLElement>('.pmd-profile-card[data-side="client"]');
    expect(card?.querySelector('.pmd-card-title')?.textContent).toBe(company.label);
    expect(card?.querySelector('.pmd-profile-kind')?.textContent).toBe('SAS');
    expect(card?.querySelector('.pmd-kind-icon[data-kind="company"]')).toBeTruthy();
    expect(card?.querySelector('[data-node-menu]')).toBeTruthy();
    expect(card?.querySelector('.pmd-party-line, .pmd-relations-box')).toBeNull();
    expect(card?.textContent).not.toContain('5000');
    return card!.querySelector<HTMLElement>('.pmd-card-title')!;
  });
  entry.click();
  expect(openFileInEditor).not.toHaveBeenCalled();
  expect(container.querySelector<HTMLElement>('[data-ide-party]')?.dataset.ideParty).toBe(company.id);
  expect(container.querySelector<HTMLInputElement>('[data-node-form] [name="label"]')?.value).toBe(company.label);
});
