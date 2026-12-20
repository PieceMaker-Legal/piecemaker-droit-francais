import assert from 'node:assert/strict';

import { schema } from '@eigenpal/docx-editor-core/prosemirror';
import { acceptChangeById, rejectChangeById } from '@eigenpal/docx-editor-core/prosemirror/commands';
import type { Node as ProseNode } from 'prosemirror-model';
import { EditorState } from 'prosemirror-state';
import { test } from 'vitest';

import { trackedChangeCards, type TrackedChangeCard } from '@/piecemaker/docx/trackedChanges';

const author = 'Jean Dupont';
const date = '2026-01-15T10:00:00Z';
const revision = { author, date };

const plain = (text: string) => schema.text(text);
const ins = (revisionId: number, text: string) => schema.text(text, [schema.marks.insertion.create({ ...revision, revisionId })]);
const del = (revisionId: number, text: string) => schema.text(text, [schema.marks.deletion.create({ ...revision, revisionId })]);
const paragraph = (content: ProseNode[], attrs: Record<string, unknown> | null = null) => schema.node('paragraph', attrs, content);
const stateOf = (...paragraphs: ProseNode[]) => EditorState.create({ doc: schema.node('doc', null, paragraphs), schema });

function run(state: EditorState, command: (state: EditorState, dispatch: (tr: EditorState['tr']) => void) => boolean) {
  let next = state;
  assert.ok(command(state, (tr) => { next = next.apply(tr); }));
  return next;
}

function decide(state: EditorState, action: 'accept' | 'reject', ids: number[]) {
  return ids.reduce((current, id) => run(current, action === 'accept' ? acceptChangeById(id) : rejectChangeById(id)), state);
}

const idsOf = (cards: TrackedChangeCard[]) => cards.map((card) => [card.revisionId, ...(card.coalescedRevisionIds ?? [])]);

function lumaLikeState() {
  return stateOf(
    paragraph([plain('Premier '), ins(101, 'ajout A'), plain(' '), del(102, 'retrait B')]),
    paragraph([ins(103, 'ajout C')], { pPrIns: { ...revision, revisionId: 107 } }),
    paragraph([del(104, 'retrait D')]),
    paragraph([ins(105, 'ajout E'), del(106, 'retrait F')]),
  );
}

test('deux passages éloignés de même auteur et même date restent deux cartes distinctes', () => {
  const cards = trackedChangeCards(stateOf(paragraph([ins(101, 'Alpha')]), paragraph([plain('milieu')]), paragraph([del(102, 'Beta')])), 'corps');
  assert.deepEqual(cards.map((card) => [card.type, card.revisionId, card.text, card.author, card.date, card.part]), [
    ['insertion', 101, 'Alpha', author, date, 'corps'],
    ['deletion', 102, 'Beta', author, date, 'corps'],
  ]);
});

test('une marque de fin de paragraphe se rattache à la révision du texte de son paragraphe', () => {
  const cards = trackedChangeCards(lumaLikeState(), 'corps');
  assert.deepEqual(idsOf(cards), [[101], [102], [103, 107], [104], [105], [106]]);
});

test('chaque révision textuelle se valide ou se refuse seule', () => {
  const state = lumaLikeState();
  const cards = trackedChangeCards(state, 'corps');
  for (const action of ['accept', 'reject'] as const) {
    for (const card of cards) {
      const ids = [card.revisionId, ...(card.coalescedRevisionIds ?? [])];
      const remaining = trackedChangeCards(decide(state, action, ids), 'corps');
      assert.deepEqual(remaining.map((item) => item.text), cards.filter((item) => item !== card).map((item) => item.text));
      assert.deepEqual(idsOf(remaining), idsOf(cards.filter((item) => item !== card)));
    }
  }
});

test('valider une suppression retire le texte et la carte', () => {
  const state = decide(lumaLikeState(), 'accept', [102]);
  assert.equal(state.doc.textContent.includes('retrait B'), false);
  assert.equal(trackedChangeCards(state, 'corps').some((card) => card.revisionId === 102), false);
});

test('un paragraphe entièrement supprimé forme une carte avec sa marque de fin', () => {
  const state = stateOf(
    paragraph([plain('Avant')]),
    paragraph([del(201, 'Paragraphe entier')], { pPrDel: { ...revision, revisionId: 202 } }),
    paragraph([plain('Après')]),
  );
  const cards = trackedChangeCards(state, 'corps');
  assert.deepEqual(cards.map((card) => [card.type, card.revisionId, card.coalescedRevisionIds, card.text]), [
    ['deletion', 201, [202], 'Paragraphe entier'],
  ]);
  assert.equal(trackedChangeCards(decide(state, 'reject', [201, 202]), 'corps').length, 0);
  assert.equal(decide(state, 'reject', [201, 202]).doc.textContent.includes('Paragraphe entier'), true);
  assert.equal(decide(state, 'accept', [201, 202]).doc.textContent.includes('Paragraphe entier'), false);
});

test('une marque de fin supprimée sans texte supprimé reste une carte propre', () => {
  const cards = trackedChangeCards(stateOf(paragraph([plain('Texte')], { pPrDel: { ...revision, revisionId: 302 } })), 'corps');
  assert.deepEqual(cards.map((card) => [card.type, card.revisionId]), [['paragraphMarkDeletion', 302]]);
});

test('les cartes portent la partie du document qui les contient', () => {
  const cards = trackedChangeCards(stateOf(paragraph([ins(401, 'Pied')])), 'rId9');
  assert.deepEqual(cards.map((card) => card.part), ['rId9']);
});
