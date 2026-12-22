import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { useReloadPlugins } from '@/modules/piecemaker-workspace-tabs/useReloadPlugins';
import { PluginsProvider } from '@/modules/plugins';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('recharge la liste des modules quand le serveur démarre après l’interface, puis s’arrête', async () => {
  vi.useFakeTimers();
  let ready = false;
  const fetchStub = vi.fn(async () => ready
    ? Response.json({ plugins: [{ name: 'piecemaker-artifacts', enabled: true }] })
    : Response.json({}, { status: 500 }));
  vi.stubGlobal('fetch', fetchStub);
  const { result } = renderHook(useReloadPlugins, { wrapper: PluginsProvider });
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(result.current.pluginsError).toBeTruthy();
  expect(result.current.plugins).toHaveLength(0);

  ready = true;
  await act(() => vi.advanceTimersByTimeAsync(2000));
  expect(result.current.plugins).toHaveLength(1);
  expect(result.current.pluginsError).toBeNull();
  const calls = fetchStub.mock.calls.length;
  await act(() => vi.advanceTimersByTimeAsync(10000));
  expect(fetchStub.mock.calls.length).toBe(calls);
});
