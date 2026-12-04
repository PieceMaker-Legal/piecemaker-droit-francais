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

function click(view: EditorView, position: number, target = document.createElement('span'), terms: string[] = ['ZETABIO', 'Jean Dupont', 'Dupont', 'Société Exemple SAS']) {
  vi.mocked(clickToPositionDom).mockReturnValue(position);
  const event = new MouseEvent('click', { button: 0, clientX: 20, clientY: 20 });
  Object.defineProperty(event, 'target', { value: target });
  return documentTargetFromEvent(event, view, view, {
    pagesContainer: document.createElement('div'), zoom: 1,
    getCoordinatesForPosition: () => null, findElementsForRange: () => [], getRectsForRange: () => [], getContainerOffset: () => ({ x: 0, y: 0 }),
  }, terms);
}

test('opens the case identity covering the click across formatted runs, without any highlight', () => {
  const strong = schema.marks.strong.create();
  const doc = schema.node('doc', null, [schema.node('paragraph', null, [
    schema.text('Signé par ZETA', [strong]),
    schema.text('BIO et jean  dupont.'),
  ])]);
  const editor = makeView(doc);

  assert.deepEqual(click(editor, 17), { kind: 'identity', text: 'ZETABIO', offset: 6, part: 'body' });
  assert.deepEqual(click(editor, 28), { kind: 'identity', text: 'jean dupont', offset: 6, part: 'body' });
  assert.deepEqual(click(editor, 22), { kind: 'identity', text: 'jean dupont', offset: 0, part: 'body' });
});

test('ignores words absent from the case base and partial words', () => {
  const doc = schema.node('doc', null, [schema.node('paragraph', null, [schema.text('Dupontel signe pour Société Exemple SAS')])]);
  const editor = makeView(doc);

  assert.equal(click(editor, 3), undefined);
  assert.equal(click(editor, 11), undefined);
  assert.deepEqual(click(editor, 25), { kind: 'identity', text: 'Société Exemple SAS', offset: 4, part: 'body' });
  assert.equal(click(editor, 25, document.createElement('span'), []), undefined);
});

test('does not open identity lookup for comments, links, or selected text', () => {
  const comment = schema.marks.comment.create();
  const doc = schema.node('doc', null, [schema.node('paragraph', null, [
    schema.text('Dupont', [comment]),
    schema.text(' et Dupont'),
  ])]);
  const editor = makeView(doc);

  assert.equal(click(editor, 3), undefined);
  assert.equal(click(editor, 12, Object.assign(document.createElement('a'), { href: '#' })), undefined);
  assert.deepEqual(click(editor, 12), { kind: 'identity', text: 'Dupont', offset: 1, part: 'body' });
  editor.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 3)));
  assert.equal(click(editor, 12), undefined);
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
