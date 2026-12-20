import assert from 'node:assert/strict';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, test, vi } from 'vitest';
import type { ComponentProps } from 'react';
import type { Comment } from '@eigenpal/docx-editor-core/types/content';
import type { DocxCommentChoice } from '@piecemaker/docx-review';

import { DocxCommentsTab } from '@/piecemaker/docx/DocxCommentsTab';

const comment = (id: number, done = false) => ({ id, author: 'Utilisateur', content: [{ type: 'paragraph', content: [{ type: 'run', content: [{ type: 'text', text: `Commentaire ${id}` }] }] }], done }) as unknown as Comment;
const choice: DocxCommentChoice = {
  commentId: 7,
  original: 'Le délai est de trente jours.',
  options: [{ id: 'option-a', text: 'Le délai est de quinze jours.', seriesId: 'serie-a', createdAt: '2026-12-01T10:00:00.000Z' }],
  selected: 'option-a',
  history: [{ optionId: null, at: '2026-12-01T09:00:00.000Z' }, { optionId: 'option-a', at: '2026-12-01T10:00:00.000Z' }],
};

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { value: vi.fn(), configurable: true });
});

function renderComments(comments: Comment[], props: Partial<ComponentProps<typeof DocxCommentsTab>> = {}) {
  const onChoose = vi.fn();
  const onReopen = vi.fn();
  const onReply = vi.fn();
  render(
    <DocxCommentsTab
      comments={comments}
      providerLabel={null}
      askEnabled={false}
      onAskEnabledChange={vi.fn()}
      questions={[]}
      partialAnswers={{}}
      onSelect={vi.fn()}
      onReply={onReply}
      onResolve={vi.fn()}
      draftQuote={null}
      onCreate={vi.fn()}
      onCancelDraft={vi.fn()}
      focusedId={null}
      choices={{ 7: choice }}
      busy={false}
      onChoose={onChoose}
      onReopen={onReopen}
      nativeRevisions={<div>Révision native</div>}
      {...props}
    />,
  );
  return { onChoose, onReopen, onReply };
}

test('shows original, alternatives, active choice, and persisted history', () => {
  const { onChoose } = renderComments([comment(7)]);

  assert.ok(screen.getByText('Le délai est de trente jours.'));
  assert.equal(screen.getByRole('button', { name: /option-a|Le délai est de quinze jours/ }).getAttribute('aria-pressed'), 'true');
  assert.equal(screen.getByLabelText('Historique des choix').querySelectorAll('li').length, 2);

  fireEvent.click(screen.getByRole('button', { name: 'Choisir le texte d’origine' }));
  assert.deepEqual(onChoose.mock.calls, [[7, null]]);

  fireEvent.click(screen.getByRole('button', { name: /Le délai est de quinze jours/ }));
  assert.deepEqual(onChoose.mock.calls[1], [7, 'option-a']);
});

test('keeps proposal text visible when its thread has no selectable anchored choice', () => {
  const reply = { ...comment(8), content: [{ type: 'paragraph', content: [{ type: 'run', content: [{ type: 'text', text: 'Question.\nPropositions\n- Version proposée.' }] }] }], parentId: 7 } as unknown as Comment;

  renderComments([comment(7), reply], { choices: {} });
  assert.ok(screen.getByText(/Propositions/));
  assert.ok(screen.getByText(/Version proposée/));
});

test('keeps the resolved accordion closed, opens it when targeted, and can reopen its thread', () => {
  const resolved = { ...comment(9, true), parentId: undefined } as Comment;
  const reply = { ...comment(10), content: [{ type: 'paragraph', content: [{ type: 'run', content: [{ type: 'text', text: 'Réponse de suivi' }] }] }], parentId: 9 } as unknown as Comment;
  const onReopen = vi.fn();
  const initialProps = { ...renderCommentsDefaults, comments: [resolved, reply], onReopen };
  const { rerender } = render(
    <DocxCommentsTab {...initialProps} />,
  );

  const section = screen.getByText('Fils résolus (1)').closest('details')!;
  assert.equal(section.open, false);
  fireEvent.click(screen.getByText('Fils résolus (1)'));
  assert.ok(screen.getByText('Réponse de suivi'));
  fireEvent.click(screen.getByRole('button', { name: 'Rouvrir le fil' }));
  assert.deepEqual(onReopen.mock.calls, [[9]]);

  fireEvent.click(screen.getByText('Fils résolus (1)'));
  rerender(<DocxCommentsTab {...initialProps} focusedId={9} />);
  assert.equal(section.open, true);
});

test('keeps native revisions alongside comments and lets the user reply to refine', () => {
  const { onReply } = renderComments([comment(7)]);

  assert.ok(screen.getByText('Révision native'));
  fireEvent.change(screen.getByRole('textbox', { name: 'Répondre au commentaire' }), { target: { value: 'Précise cette version.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Envoyer' }));
  assert.equal(onReply.mock.calls[0][1], 'Précise cette version.');
});

const renderCommentsDefaults = {
  comments: [] as Comment[],
  providerLabel: null,
  askEnabled: false,
  onAskEnabledChange: vi.fn(),
  questions: [],
  partialAnswers: {},
  onSelect: vi.fn(),
  onReply: vi.fn(),
  onResolve: vi.fn(),
  draftQuote: null,
  onCreate: vi.fn(),
  onCancelDraft: vi.fn(),
  focusedId: null,
  choices: {},
  busy: false,
  onChoose: vi.fn(),
  onReopen: vi.fn(),
  nativeRevisions: null,
};

test('le lien du commentaire est indépendant du bouton de navigation', () => {
  const onSelect = vi.fn();
  const linked = { ...comment(1), content: [{ type: 'paragraph', content: [{ type: 'run', content: [{ type: 'text', text: 'Voir [source](#source)' }] }] }] } as unknown as Comment;
  renderComments([linked], { onSelect });
  const link = screen.getByRole('link', { name: 'source' });
  assert.equal(link.closest('button'), null);
  fireEvent.click(link);
  assert.equal(onSelect.mock.calls.length, 0);
  fireEvent.click(screen.getByTitle('Voir dans le document'));
  assert.deepEqual(onSelect.mock.calls, [[1]]);
});
