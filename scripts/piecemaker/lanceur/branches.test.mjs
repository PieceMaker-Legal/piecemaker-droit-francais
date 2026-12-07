import assert from 'node:assert/strict';
import test from 'node:test';

import { assembleBranches, parseWorktrees } from './branches.mjs';

const worktrees = parseWorktrees([
  'worktree /depot\nHEAD aaa\nbranch refs/heads/main',
  'worktree /ailleurs\nHEAD bbb\nbranch refs/heads/feat/exemple',
  'worktree /tmp/perdu\nHEAD ccc\nbranch refs/heads/vieille\nprunable gitdir file points to non-existent location',
  'worktree /agent\nHEAD ddd\ndetached',
].join('\n\n'));

test('worktrees indexés par branche, sans les orphelins ni les têtes détachées', () => {
  assert.deepEqual([...worktrees], [['main', '/depot'], ['feat/exemple', '/ailleurs']]);
});

test('branches locales et distantes fusionnées, main en tête puis par date', () => {
  const refs = [
    'refs/heads/feat/exemple\t1111111\t300\tlocal en avance',
    'refs/remotes/origin/feat/exemple\t2222222\t200\tdistant',
    'refs/remotes/origin/HEAD\t3333333\t100\t',
    'refs/remotes/origin/fix/distante\t4444444\t250\tseulement distante',
    'refs/heads/main\t5555555\t100\tbase',
    'refs/remotes/origin/main\t5555555\t100\tbase',
  ].join('\n');
  const list = assembleBranches(refs, worktrees);
  assert.deepEqual(list.map((branch) => branch.nom), ['main', 'feat/exemple', 'fix/distante']);
  assert.deepEqual(list[1], { nom: 'feat/exemple', date: 300, sujet: 'local en avance', local: '1111111', distante: '2222222', dossier: '/ailleurs' });
  assert.equal(list[2].local, null);
  assert.equal(assembleBranches(refs, worktrees, { limit: 2 }).length, 2);
});
