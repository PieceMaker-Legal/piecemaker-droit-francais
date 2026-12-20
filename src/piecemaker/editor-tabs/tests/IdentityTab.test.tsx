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

test('keeps the card open when the document re-renders with the same consultation', () => {
  const opened = vi.fn();
  const closed = vi.fn();
  window.addEventListener('piecemaker:identity-open', opened);
  window.addEventListener('piecemaker:identity-close', closed);
  const consultation = () => ({ projectId: 'dossier-fictif', text: 'École Fictive', offset: 2, part: 'body' as const });

  const { rerender } = render(<IdentityTab mode="open" text="École Fictive" consultation={consultation()} onClose={vi.fn()} />);
  rerender(<IdentityTab mode="open" text="École Fictive" consultation={consultation()} onClose={vi.fn()} />);

  window.removeEventListener('piecemaker:identity-open', opened);
  window.removeEventListener('piecemaker:identity-close', closed);
  assert.equal(opened.mock.calls.length, 1);
  assert.equal(closed.mock.calls.length, 0);
});
