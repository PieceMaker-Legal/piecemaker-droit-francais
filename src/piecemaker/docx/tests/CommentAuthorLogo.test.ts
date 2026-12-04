import { describe, expect, it } from 'vitest';

import { aiProvider } from '@/piecemaker/docx/CommentAuthorLogo';

describe('aiProvider', () => {
  it('recognises comments written by Claude, Codex or Mistral', () => {
    expect(['Claude', 'Jean Dupont', ' codex ', 'Mistral'].map(aiProvider)).toEqual(['claude', null, 'codex', 'mistral']);
  });
});
