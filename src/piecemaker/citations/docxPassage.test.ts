import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { Schema } from 'prosemirror-model';
import { describe, expect, it, vi } from 'vitest';

import { citationRangeInDoc, highlightCitationInDocx } from '@/piecemaker/citations/docxPassage';

const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: { group: 'block', content: 'text*', toDOM: () => ['p', 0] },
    text: {},
  },
});

function docWith(text: string) {
  return schema.node('doc', null, [schema.node('paragraph', null, [schema.text(text)])]);
}

describe('citationRangeInDoc', () => {
  it('localise l’extrait cité', () => {
    const doc = docWith('Bonjour, Gaston !');
    const range = citationRangeInDoc(doc, 'Gaston');
    expect(range).not.toBeNull();
    expect(doc.textBetween(range!.from, range!.to)).toBe('Gaston');
  });

  it('ignore un extrait absent', () => {
    expect(citationRangeInDoc(docWith('Bonjour, Gaston !'), 'introuvable')).toBeNull();
  });
});

describe('highlightCitationInDocx', () => {
  it('fait défiler jusqu’au passage même si l’éditeur n’a pas la sélection', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.stubGlobal('CSS', { highlights: { set: vi.fn(), delete: vi.fn() } });
    const host = document.createElement('div');
    document.body.appendChild(host);
    const view = new EditorView(host, { state: EditorState.create({ doc: docWith('Bonjour, Gaston !') }) });
    try {
      expect(highlightCitationInDocx([view], 'Gaston')).toBe(true);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
    } finally {
      view.destroy();
      host.remove();
      vi.unstubAllGlobals();
    }
  });
});
