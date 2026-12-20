import { render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { expect, it, vi } from 'vitest';

import SecondChat from '@/modules/piecemaker-workspace-tabs/SecondChat';

const createSession = vi.hoisted(() => vi.fn());
vi.mock('@/shared/api', () => ({ api: { providers: { createSession } } }));
vi.mock('@/shared/selectedProvider', () => ({ readSelectedProvider: () => 'codex' }));
vi.mock('@/piecemaker/editor-tabs/SessionTab', () => ({ SessionTab: ({ id }: { id: string }) => <p>{id}</p> }));

it('réserve une seule session sans envoyer de message et ignore une ouverture annulée', async () => {
  const onSession = vi.fn();
  const chat = (session: string | null) => <StrictMode><SecondChat instance="second" projectPath="/exemple" session={session} onSession={onSession} /></StrictMode>;
  createSession.mockResolvedValueOnce(Response.json({ data: { sessionId: 'session-b' } }));
  const view = render(chat(null));
  await waitFor(() => expect(onSession).toHaveBeenCalledExactlyOnceWith('session-b'));
  expect(createSession).toHaveBeenCalledExactlyOnceWith({ projectPath: '/exemple', provider: 'codex' });
  view.rerender(chat('session-b'));
  expect(screen.getByText('session-b')).toBeTruthy();
  view.unmount();
  createSession.mockResolvedValueOnce(Response.json({ data: { sessionId: 'session-c' } }));
  render(chat(null)).unmount();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(onSession).toHaveBeenCalledTimes(1);
});

it('signale un échec sans réutiliser la session principale', async () => {
  createSession.mockResolvedValueOnce(new Response(null, { status: 500 }));
  const onSession = vi.fn();
  render(<SecondChat instance="second" projectPath="/exemple" session={null} onSession={onSession} />);
  expect(await screen.findByText(/Impossible de créer/)).toBeTruthy();
  expect(onSession).not.toHaveBeenCalled();
});
