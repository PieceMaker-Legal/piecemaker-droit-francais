import { afterEach, expect, it, vi } from 'vitest';
import { highlightIdentities } from '@/piecemaker/docx/identityHighlights';

const registry = new Map<string, { ranges: Range[] }>();

afterEach(() => {
  registry.clear();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

function setup() {
  vi.stubGlobal('Highlight', class { ranges: Range[]; constructor(...ranges: Range[]) { this.ranges = ranges; } });
  vi.stubGlobal('CSS', { highlights: registry });
  document.body.innerHTML = '<div id="root"><div class="layout-paragraph"><span>Contrat de Jean </span><span><b>Dupont</b> et </span><a>ZETABIO</a><span> pour ZETABIO.</span></div></div>';
  return document.getElementById('root') as HTMLElement;
}

it('surligne les noms du dossier, même répartis sur plusieurs runs, hors liens', () => {
  const stop = highlightIdentities(setup(), ['Jean Dupont', 'ZETABIO']);
  const ranges = registry.get('piecemaker-docx-identity')?.ranges ?? [];
  expect(ranges.map((range) => range.toString())).toEqual(['Jean Dupont', 'ZETABIO']);
  expect(ranges[1].startContainer.parentElement?.tagName).toBe('SPAN');
  stop();
  expect(registry.size).toBe(0);
});

it('ne fait rien sans termes', () => {
  highlightIdentities(setup(), []);
  expect(registry.size).toBe(0);
});
