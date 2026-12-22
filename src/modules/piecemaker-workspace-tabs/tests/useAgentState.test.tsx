import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { agentApi } from '@/modules/piecemaker-workspace-tabs/agent/agentApi';
import type { AgentState } from '@/modules/piecemaker-workspace-tabs/agent/agentApi';
import { useAgentState } from '@/modules/piecemaker-workspace-tabs/agent/useAgentState';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('attend la réponse en cours avant de redemander l’état', async () => {
  vi.useFakeTimers();
  let answer = (_state: AgentState) => {};
  const state = vi.spyOn(agentApi, 'state').mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
  const { unmount } = renderHook(() => useAgentState('/dossier-fictif'));

  await act(() => vi.advanceTimersByTimeAsync(10_000));
  expect(state).toHaveBeenCalledTimes(1);

  await act(async () => { answer({ revision: 1, orchestrator: { running: false }, providers: [] } as unknown as AgentState); });
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  expect(state).toHaveBeenCalledTimes(2);
  unmount();
});
