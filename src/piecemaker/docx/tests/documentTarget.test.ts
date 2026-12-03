import assert from 'node:assert/strict';

import { EditorState, TextSelection } from 'prosemirror-state';
import { Schema } from 'prosemirror-model';
import { EditorView } from 'prosemirror-view';
import { afterEach, test, vi } from 'vitest';
import { clickToPositionDom } from '@eigenpal/docx-editor-core/layout-bridge/clickToPositionDom';

import { documentTargetFromEvent } from '@/piecemaker/docx/documentTarget';

vi.mock('@eigenpal/docx-editor-core/layout-bridge/clickToPositionDom', () => ({ clickToPositionDom: vi.fn() }));

const schema = new Schema({
  nodes: { doc: { content: 'block+', toDOM: () => ['div', 0] }, paragraph: { attrs: { _originalRunBoundaries: { default: null } }, content: 'inline*', group: 'block', toDOM: () => ['p', 0] }, text: { group: 'inline' } },
  marks: {
    highlight: { attrs: { color: { default: 'yellow' } }, toDOM: () => ['mark', 0] },
    strong: { toDOM: () => ['strong', 0] },
    comment: { toDOM: () => ['span', 0] },
    footnoteRef: { attrs: { id: {}, noteType: { default: 'footnote' } }, toDOM: () => ['sup', 0] },
  },
});

let view: EditorView | undefined;

afterEach(() => {
  view?.destroy();
  view = undefined;
  vi.clearAllMocks();
});

function makeView(content: ReturnType<typeof schema.node>) {
  view = new EditorView(document.createElement('div'), { state: EditorState.create({ schema, doc: content }) });
  return view;
}

function click(view: EditorView, position: number, target = document.createElement('span')) {
  vi.mocked(clickToPositionDom).mockReturnValue(position);
  const event = new MouseEvent('click', { button: 0, clientX: 20, clientY: 20 });
  Object.defineProperty(event, 'target', { value: target });
  return documentTargetFromEvent(event, view, view, {
    pagesContainer: document.createElement('div'), zoom: 1,
    getCoordinatesForPosition: () => null, findElementsForRange: () => [], getRectsForRange: () => [], getContainerOffset: () => ({ x: 0, y: 0 }),
  });
}

test('joins highlighted text runs and returns the clicked character offset', () => {
  const highlight = schema.marks.highlight.create();
  const strong = schema.marks.strong.create();
  const doc = schema.node('doc', null, [schema.node('paragraph', null, [
    schema.text('ZETA', [highlight, strong]),
    schema.text('BIO', [highlight]),
  ])]);
  const editor = makeView(doc);

  assert.deepEqual(click(editor, 6), { kind: 'identity', text: 'ZETABIO', offset: 5, part: 'body' });
});

test('does not open identity lookup for ordinary shading, comments, links, or selected text', () => {
  const highlight = schema.marks.highlight.create();
  const yellow = schema.marks.highlight.create({ color: '#FFFF00' });
  const comment = schema.marks.comment.create();
  const doc = schema.node('doc', null, [schema.node('paragraph', { _originalRunBoundaries: [{ text: 'ombre', formatting: { shading: { fill: { rgb: 'FFFF00' } } } }] }, [
    schema.text('ombre', [yellow]),
    schema.text('commenté', [highlight, comment]),
    schema.text('lié', [highlight]),
  ])]);
  const editor = makeView(doc);

  assert.equal(click(editor, 2), undefined);
  assert.equal(click(editor, 7), undefined);
  assert.equal(click(editor, 12, Object.assign(document.createElement('a'), { href: '#' })), undefined);
  editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 3)));
  assert.equal(click(editor, 2), undefined);
});

test('opens the native footnote from the keyboard with its OOXML identifier', () => {
  const footnote = schema.marks.footnoteRef.create({ id: 8, noteType: 'footnote' });
  const doc = schema.node('doc', null, [schema.node('paragraph', null, [schema.text('8', [footnote])])]);
  const editor = makeView(doc);
  editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1)));

  assert.deepEqual(documentTargetFromEvent(new KeyboardEvent('keydown', { key: 'Enter' }), editor, editor, {
    pagesContainer: document.createElement('div'), zoom: 1,
    getCoordinatesForPosition: () => null, findElementsForRange: () => [], getRectsForRange: () => [], getContainerOffset: () => ({ x: 0, y: 0 }),
  }), {
    kind: 'note', part: 'body', type: 'footnote', id: 8,
  });
});
