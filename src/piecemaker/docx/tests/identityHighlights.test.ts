import { afterEach, expect, it, vi } from 'vitest';
import { highlightIdentities } from '@/piecemaker/docx/identityHighlights';

const registry = new Map<string, Set<Range>>();

afterEach(() => {
  registry.clear();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

function setup() {
  vi.stubGlobal('Highlight', class extends Set<Range> { constructor(...ranges: Range[]) { super(ranges); } });
  vi.stubGlobal('CSS', { highlights: registry });
  document.body.innerHTML = '<div id="root"><div class="layout-paragraph"><span>Contrat de Jean </span><span><b>Dupont</b> et </span><a>ZETABIO</a><span> pour ZETABIO.</span></div></div>';
  return document.getElementById('root') as HTMLElement;
}

function mount(id: string, text: string) {
  const root = document.createElement('div');
  root.id = id;
  root.innerHTML = `<div class="layout-paragraph"><span>${text}</span></div>`;
  document.body.appendChild(root);
  return root;
}

it('surligne les noms du dossier, même répartis sur plusieurs runs, hors liens', () => {
  const stop = highlightIdentities(setup(), ['Jean Dupont', 'ZETABIO']);
  const ranges = [...(registry.get('piecemaker-docx-identity') ?? [])];
  expect(ranges.map((range) => range.toString())).toEqual(['Jean Dupont', 'ZETABIO']);
  expect(ranges[1].startContainer.parentElement?.tagName).toBe('SPAN');
  stop();
  expect(registry.size).toBe(0);
});

it('ne fait rien sans termes', () => {
  highlightIdentities(setup(), []);
  expect(registry.size).toBe(0);
});

it('garde les surlignages d’une consultation encore ouverte quand une autre se ferme ou se met à jour', async () => {
  vi.stubGlobal('Highlight', class extends Set<Range> { constructor(...ranges: Range[]) { super(ranges); } });
  vi.stubGlobal('CSS', { highlights: registry });
  const first = mount('premier', 'Contrat de Jean Dupont.');
  const second = mount('second', 'Avenant de Jean Dupont.');
  const stopFirst = highlightIdentities(first, ['Jean Dupont']);
  const stopSecond = highlightIdentities(second, ['Jean Dupont']);
  const shared = registry.get('piecemaker-docx-identity');
  expect([...shared ?? []].map((range) => range.startContainer.parentElement?.closest('[id]')?.id)).toEqual(['premier', 'second']);

  first.querySelector('.layout-paragraph')!.textContent = 'Texte sans nom.';
  await vi.waitFor(() => expect([...shared ?? []].map((range) => range.startContainer.parentElement?.closest('[id]')?.id)).toEqual(['second']));

  stopFirst();
  expect([...shared ?? []].map((range) => range.toString())).toEqual(['Jean Dupont']);
  expect(registry.size).toBe(1);
  stopSecond();
  expect(registry.size).toBe(0);
});
