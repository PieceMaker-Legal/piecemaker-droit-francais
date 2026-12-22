import { useEffect } from 'react';

import { usePlugins } from '@/modules/plugins';

const SERVER_RETRY_MS = 2000;

export function useReloadPlugins() {
  const context = usePlugins();
  const { pluginsError, refreshPlugins } = context;
  useEffect(() => {
    if (!pluginsError) return undefined;
    const timer = window.setInterval(() => void refreshPlugins(), SERVER_RETRY_MS);
    return () => window.clearInterval(timer);
  }, [pluginsError, refreshPlugins]);
  return context;
}
