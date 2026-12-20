import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { inject, locateWord, mappingRows, variantOperations, writingRemovalOperations } from '../identity-viewer.js';
import { knowledgeApi } from '../api.js';
import type { KnowledgeMapping, KnowledgeNode, KnowledgeSnapshot } from '../types.js';

const node = (projectId: string, id: string, label: string, aliases: string[] = [], kind: KnowledgeNode['kind'] = 'person'): KnowledgeNode => ({ projectId, id, kind, label, aliases, data: { code: id.replace('entity:', '') }, date: null, createdAt: '', updatedAt: '' });
const mapping = (projectId: string, nodeId: string, real: string, masked: string): KnowledgeMapping => ({ projectId, nodeId, real, masked, data: {} });

const graphs = (): Map<string, KnowledgeSnapshot> => new Map([
  ['dossier-a', {
    projectId: 'dossier-a',
    nodes: [
      node('dossier-a', 'entity:PERSONNE_PHYSIQUE_01', 'Jean Dupont', ['J. Dupont']),
      node('dossier-a', 'document:1', 'Contrat.pdf', [], 'document'),
    ],
    links: [],
    mappings: [
      mapping('dossier-a', 'entity:PERSONNE_PHYSIQUE_01', 'Jean Dupont', 'PERSONNE_PHYSIQUE_01'),
      mapping('dossier-a', 'entity:PERSONNE_PHYSIQUE_01', 'J. Dupont', 'PERSONNE_PHYSIQUE_01'),
    ],
  }],
  ['dossier-b', {
    projectId: 'dossier-b',
    nodes: [node('dossier-b', 'entity:PERSONNE_MORALE_01', 'Société Exemple SAS', [], 'company')],
    links: [],
    mappings: [mapping('dossier-b', 'entity:PERSONNE_MORALE_01', 'Société Exemple SAS', 'PERSONNE_MORALE_01')],
  }],
]);

describe('locateWord', () => {
  it('retrouve le pseudonyme et son dossier quelle que soit la casse', () => {
    expect(locateWord('société exemple sas', graphs())).toEqual([{ projectId: 'dossier-b', nodeId: 'entity:PERSONNE_MORALE_01', word: 'Société Exemple SAS' }]);
  });

  it('retrouve une entité depuis son code', () => {
    expect(locateWord('PERSONNE_PHYSIQUE_01', graphs())).toEqual([{ projectId: 'dossier-a', nodeId: 'entity:PERSONNE_PHYSIQUE_01', word: 'Jean Dupont' }]);
  });

  it('ne renvoie rien pour un mot inconnu', () => {
    expect(locateWord('Paris', graphs())).toEqual([]);
  });
});

describe('mappingRows', () => {
  it('liste une ligne par écriture, tous dossiers confondus, sans les documents', () => {
    const rows = mappingRows(graphs(), [{ projectId: 'dossier-b', name: 'B', mappings: 1 }, { projectId: 'dossier-a', name: 'A', mappings: 2 }]);
    expect(rows.map((row) => [row.projectId, row.masked, row.real])).toEqual([
      ['dossier-b', 'PERSONNE_MORALE_01', 'Société Exemple SAS'],
      ['dossier-a', 'PERSONNE_PHYSIQUE_01', 'J. Dupont'],
      ['dossier-a', 'PERSONNE_PHYSIQUE_01', 'Jean Dupont'],
    ]);
  });
});

describe('variantOperations', () => {
  it('rattache une autre écriture au code de l’entité', () => {
    const graph = graphs().get('dossier-a')!;
    const operations = variantOperations(graph.nodes[0], graph, '  M. Dupont ');
    expect(operations[0]).toMatchObject({ op: 'upsertNode', node: { aliases: ['J. Dupont', 'M. Dupont'] } });
    expect(operations[1]).toEqual({ op: 'upsertMapping', mapping: { nodeId: 'entity:PERSONNE_PHYSIQUE_01', real: 'M. Dupont', masked: 'PERSONNE_PHYSIQUE_01' } });
  });
});

describe('writingRemovalOperations', () => {
  it('retire une écriture et promeut la suivante quand le nom principal disparaît', () => {
    const graph = graphs().get('dossier-a')!;
    expect(writingRemovalOperations(graph.nodes[0], graph, 'Jean Dupont')).toEqual([
      { op: 'upsertNode', node: { id: 'entity:PERSONNE_PHYSIQUE_01', kind: 'person', label: 'J. Dupont', aliases: [], data: { code: 'PERSONNE_PHYSIQUE_01' } } },
      { op: 'deleteMapping', mapping: { nodeId: 'entity:PERSONNE_PHYSIQUE_01', real: 'Jean Dupont' } },
      { op: 'excludeAlias', exclusion: { entite: 'entity:PERSONNE_PHYSIQUE_01', alias: 'Jean Dupont' } },
    ]);
  });

  it('supprime l’entité quand sa dernière écriture est retirée', () => {
    const graph = graphs().get('dossier-b')!;
    expect(writingRemovalOperations(graph.nodes[0], graph, 'Société Exemple SAS')).toEqual([{ op: 'deleteNode', nodeId: 'entity:PERSONNE_MORALE_01' }]);
  });
});

describe('deletion from the identity viewer', () => {
  let dom: JSDOM;
  let dispose: () => void;
  let container: HTMLElement;

  beforeEach(() => {
    dom = new JSDOM('<div id="viewer"></div>');
    for (const name of ['window', 'document', 'HTMLElement', 'MutationObserver', 'Event', 'FormData'] as const) vi.stubGlobal(name, dom.window[name]);
    const graph = { ...graphs().get('dossier-a')!, citations: [] };
    vi.spyOn(knowledgeApi, 'projects').mockResolvedValue({ projects: [{ projectId: graph.projectId, name: 'Dossier fictif', mappings: 2 }] });
    vi.spyOn(knowledgeApi, 'graph').mockResolvedValue(graph);
    container = dom.window.document.getElementById('viewer')!;
    dispose = inject();
    dom.window.dispatchEvent(new dom.window.CustomEvent('piecemaker:identity-open', { detail: { text: 'Jean Dupont', container, onClose: vi.fn() } }));
  });

  afterEach(() => { dispose(); dom.window.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('refreshes the viewer after the entity is deleted', async () => {
    const graph = graphs().get('dossier-a')!;
    const update = vi.spyOn(knowledgeApi, 'update').mockImplementation(async () => {
      vi.mocked(knowledgeApi.graph).mockResolvedValue({ ...graph, nodes: [], mappings: [] });
      return { ok: true, counts: { nodes: 1, links: 0, mappings: 0, citations: 0 } };
    });
    await vi.waitFor(() => expect(container.querySelector('[data-delete-entity]')).not.toBeNull());
    container.querySelector<HTMLButtonElement>('[data-delete-entity]')!.click();
    container.querySelector<HTMLButtonElement>('[data-delete-scope="dossier"]')!.click();
    await vi.waitFor(() => expect(container.querySelector('[data-node-form]')).toBeNull());
    expect(update).toHaveBeenCalledExactlyOnceWith(graph.projectId, [
      { op: 'excludeTerm', term: 'Jean Dupont' },
      { op: 'excludeTerm', term: 'J. Dupont' },
      { op: 'deleteNode', nodeId: graph.nodes[0].id },
    ]);
    expect(container.textContent).toContain('Aucun pseudonyme sélectionné.');
  });

  it('keeps the profile visible when the database rejects deletion', async () => {
    vi.spyOn(knowledgeApi, 'update').mockRejectedValue(new Error('Base indisponible'));
    await vi.waitFor(() => expect(container.querySelector('[data-delete-entity]')).not.toBeNull());
    container.querySelector<HTMLButtonElement>('[data-delete-entity]')!.click();
    container.querySelector<HTMLButtonElement>('[data-delete-scope="dossier"]')!.click();
    await vi.waitFor(() => expect(container.querySelector('[data-delete-error]')!.textContent).toBe('Base indisponible'));
    expect(container.querySelector('[data-node-form]')).not.toBeNull();
    expect(container.querySelector<HTMLButtonElement>('[data-delete-entity]')!.disabled).toBe(false);
  });
});

describe('identity consultation from a document', () => {
  let dom: JSDOM;
  let dispose: () => void;
  let container: HTMLElement;
  const projectId = 'dossier-a';

  beforeEach(() => {
    dom = new JSDOM('<div id="viewer"></div>');
    for (const name of ['window', 'document', 'HTMLElement', 'MutationObserver', 'Event', 'FormData'] as const) vi.stubGlobal(name, dom.window[name]);
    vi.spyOn(knowledgeApi, 'projects').mockResolvedValue({ projects: [
      { projectId: 'dossier-a', name: 'Dossier A', mappings: 2 },
      { projectId: 'dossier-b', name: 'Dossier B', mappings: 1 },
    ] });
    vi.spyOn(knowledgeApi, 'graph').mockResolvedValue({ ...graphs().get(projectId)!, citations: [] });
    container = dom.window.document.getElementById('viewer')!;
    dispose = inject();
  });

  afterEach(() => { dispose(); dom.window.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('reads only the requested dossier graph and shows the existing party fiche', async () => {
    const update = vi.spyOn(knowledgeApi, 'update');
    dom.window.dispatchEvent(new dom.window.CustomEvent('piecemaker:identity-open', { detail: {
      text: 'Jean Dupont', container, onClose: vi.fn(),
      consultation: { projectId, text: 'Jean Dupont', offset: 4, part: 'body' },
    } }));

    await vi.waitFor(() => expect(container.querySelector('[data-node-form]')).not.toBeNull());
    expect(knowledgeApi.projects).not.toHaveBeenCalled();
    expect(knowledgeApi.graph).toHaveBeenCalledExactlyOnceWith(projectId);
    expect(update).not.toHaveBeenCalled();
  });

  it('does not fall back to the chat-wide search when consultation context is invalid', () => {
    dom.window.dispatchEvent(new dom.window.CustomEvent('piecemaker:identity-open', { detail: {
      text: 'Jean Dupont', container, onClose: vi.fn(),
      consultation: { projectId, text: 'Jean Dupont', offset: 30, part: 'body' },
    } }));

    expect(knowledgeApi.projects).not.toHaveBeenCalled();
    expect(knowledgeApi.graph).not.toHaveBeenCalled();
  });

  it('asks the user to choose when the same name maps to two identities in one dossier', async () => {
    const graph = { ...graphs().get(projectId)!, citations: [] };
    const secondNode = node(projectId, 'entity:Madame Claire Reynaud', 'PERSONNE_02');
    vi.mocked(knowledgeApi.graph).mockResolvedValue({
      ...graph,
      nodes: [...graph.nodes, secondNode],
      mappings: [...graph.mappings, mapping(projectId, secondNode.id, 'Jean Dupont', 'Madame Claire Reynaud')],
    });
    dom.window.dispatchEvent(new dom.window.CustomEvent('piecemaker:identity-open', { detail: {
      text: 'Jean Dupont', container, onClose: vi.fn(),
      consultation: { projectId, text: 'Jean Dupont', offset: 2, part: 'body' },
    } }));

    await vi.waitFor(() => expect(container.querySelector('[aria-label="Identité"]')).not.toBeNull());
    const choice = container.querySelector<HTMLSelectElement>('[aria-label="Identité"]');
    expect([...choice!.options].filter((option) => !option.disabled)).toHaveLength(2);
    expect(container.querySelector('.pmd-identity-header, .pmd-identity-context')).toBeNull();
    if (choice) {
      choice.value = '1';
      choice.dispatchEvent(new dom.window.Event('change'));
    }
    await vi.waitFor(() => expect(container.querySelector('[data-node-form] [data-profile-name]')?.textContent).toBe('PERSONNE_02'));
  });

  it('matches accented names and replaces the fiche after close and reopen', async () => {
    const graph = { ...graphs().get(projectId)!, citations: [] };
    const accentedNode = node(projectId, 'entity:patients', 'École Fictive');
    vi.mocked(knowledgeApi.graph).mockResolvedValue({
      ...graph,
      nodes: [...graph.nodes, accentedNode],
      mappings: [...graph.mappings, mapping(projectId, accentedNode.id, 'École Fictive', 'patients')],
    });
    const onClose = vi.fn();
    const open = (text: string) => dom.window.dispatchEvent(new dom.window.CustomEvent('piecemaker:identity-open', { detail: {
      text, container, onClose, consultation: { projectId, text, offset: 1, part: 'body' },
    } }));
    open('ÉCOLE FICTIVE');
    await vi.waitFor(() => expect(container.querySelector('[data-node-form] [data-profile-name]')?.textContent).toBe('École Fictive'));
    expect(container.querySelector('.pmd-identity-header, .pmd-identity-context, [data-identity-tab], [data-identity-close]')).toBeNull();
    dom.window.dispatchEvent(new dom.window.Event('piecemaker:identity-close'));
    vi.mocked(knowledgeApi.graph).mockResolvedValue(graph);
    open('Jean Dupont');
    await vi.waitFor(() => expect(container.querySelector('[data-node-form] [data-profile-name]')?.textContent).toBe('Jean Dupont'));
    expect(knowledgeApi.graph).toHaveBeenNthCalledWith(1, projectId);
    expect(knowledgeApi.graph).toHaveBeenNthCalledWith(2, projectId);
  });

  it('keeps the chat-wide lookup when no consultation dossier is supplied', async () => {
    vi.mocked(knowledgeApi.graph).mockResolvedValue({ ...graphs().get(projectId)!, citations: [] });
    dom.window.dispatchEvent(new dom.window.CustomEvent('piecemaker:identity-open', { detail: {
      text: 'Jean Dupont', container, onClose: vi.fn(),
    } }));

    await vi.waitFor(() => expect(container.querySelector('[data-node-form]')).not.toBeNull());
    expect(knowledgeApi.projects).toHaveBeenCalledOnce();
    expect(knowledgeApi.graph).toHaveBeenCalledTimes(2);
    expect(knowledgeApi.graph).toHaveBeenNthCalledWith(1, 'dossier-a');
    expect(knowledgeApi.graph).toHaveBeenNthCalledWith(2, 'dossier-b');
  });
});
