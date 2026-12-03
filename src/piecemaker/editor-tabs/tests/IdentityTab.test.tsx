import assert from 'node:assert/strict';

import { render, screen } from '@testing-library/react';
import { test, vi } from 'vitest';

import { IdentityTab } from '@/piecemaker/editor-tabs/IdentityTab';

test('passes document consultation context and reports an unavailable dossier plugin', () => {
  const listener = vi.fn();
  window.addEventListener('piecemaker:identity-open', listener, { once: true });
  const consultation = { projectId: 'dossier-fictif', text: 'École Fictive', offset: 2, part: 'body' as const };

  render(<IdentityTab mode="open" text={consultation.text} consultation={consultation} onClose={vi.fn()} />);

  assert.deepEqual((listener.mock.calls[0][0] as CustomEvent).detail.consultation, consultation);
  assert.match(screen.getByRole('status').textContent ?? '', /indisponible/);
});
