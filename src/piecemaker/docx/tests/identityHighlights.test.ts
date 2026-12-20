import { afterEach, expect, it, vi } from 'vitest';
import { highlightIdentities, renderedSourceRanges } from '@/piecemaker/docx/identityHighlights';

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

it('surligne la citation dans le corps et le titre dans la bonne note sans modifier le document', () => {
  const root = setup();
  root.innerHTML = '<div class="layout-paragraph"><span data-pm-start="1" data-pm-end="9">« Texte </span><span data-pm-start="9" data-pm-end="16">cité. »</span></div><div class="layout-footnote-content">1 Rapport fictif</div><div class="layout-footnote-content">2 Rapport fictif</div>';
  const before = root.innerHTML;
  const ranges = renderedSourceRanges(root, [{
    entry: { type: 'footnote', id: 9, number: 2, title: 'Rapport fictif', quote: 'Texte cité', excerpt: '« Texte cité. »', status: 'vert' },
    quote: { from: 3, to: 13 }, reference: { from: 16, to: 17 },
  }]);
  expect(ranges.map(String)).toEqual(['Rapport fictif', 'Texte ', 'cité']);
  expect(ranges[0].startContainer.parentElement).toBe(root.lastElementChild);
  expect(root.innerHTML).toBe(before);
});
