import assert from 'node:assert/strict';

import { schema } from '@eigenpal/docx-editor-core/prosemirror';
import { createComment } from '@eigenpal/docx-editor-core/prosemirror/commentOps';
import { createCommentIdAllocator } from '@eigenpal/docx-editor-core/prosemirror/commentIdAllocator';
import { EditorState } from 'prosemirror-state';
import { test } from 'vitest';

import { chooseCommentText, commentChoices, getCommentText } from '@/piecemaker/docx/commentChoices';

test('un choix ne modifie que le passage ancré, conserve la marque et se remplace après affinage', () => {
  const ids = createCommentIdAllocator();
  const thread = createComment(ids, 'Délai proposé.\nPropositions\n- 30 jours\n- 45 jours', 'Jean');
  const mark = schema.marks.comment.create({ commentId: thread.id });
  const doc = schema.node('doc', null, [schema.node('paragraph', null, [
    schema.text('90 jours puis '), schema.text('90 jours', [mark]), schema.text('.'),
  ])]);
  let state = EditorState.create({ schema, doc });
  const first = commentChoices([thread], {}, doc)[thread.id];
  assert.equal(first.original, '90 jours');
  const a = chooseCommentText(state, first, '0');
  assert.deepEqual(a.commands.map(item => item.type), ['add-options', 'select']);
  state = state.apply(a.transaction);
  assert.equal(state.doc.textContent, '90 jours puis 30 jours.');
  const saved = { ...first, selected: '0' };
  const reply = createComment(ids, 'Propositions\n- 30 jours\n- 60 jours', 'Jean', thread.id);
  const next = commentChoices([thread, reply], { [thread.id]: saved }, state.doc)[thread.id];
  assert.deepEqual(next.options.map(o => o.text), ['30 jours', '45 jours', '60 jours']);
  const b = chooseCommentText(state, next, '2', saved);
  state = state.apply(b.transaction);
  assert.equal(state.doc.textContent, '90 jours puis 60 jours.');
  const selected = { ...next, selected: '2' };
  const undo = chooseCommentText(state, selected, null, selected);
  assert.ok(state.apply(undo.transaction).doc.eq(doc));
  const manual = state.apply(state.tr.insertText('X', 16));
  assert.throws(() => chooseCommentText(manual, selected, '1', selected), /a été modifié/);
});

test('les sauts de ligne Word séparent les propositions sans transformer une liste ordinaire en choix', () => {
  const content = [{ type: 'paragraph' as const, content: [{ type: 'run' as const, content: [
    { type: 'text' as const, text: 'Propositions' }, { type: 'break' as const }, { type: 'text' as const, text: '- Un jour' },
  ] }] }];
  assert.equal(getCommentText(content), 'Propositions\n- Un jour');
  const comment = createComment(createCommentIdAllocator(), 'Vérifier\n- date\n- lieu', 'Jean');
  assert.deepEqual(commentChoices([comment], {}, schema.node('doc', null, [schema.node('paragraph')])), {});
});
