import { Columns3 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { agentApi, requestWorkspacePanel, useCentralAgent } from '@/modules/piecemaker-workspace-tabs';

export function SidebarShortcuts() {
  const { t } = useTranslation('sidebar');
  const central = useCentralAgent();
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  if (!central) return null;

  const open = async () => {
    setOpening(true);
    setError(null);
    try {
      const { sessionId } = await agentApi.openCentral();
      window.dispatchEvent(new CustomEvent('piecemaker:central-session', { detail: sessionId }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="mt-2.5">
      <button
        type="button"
        className="mb-2 flex h-8 w-full items-center gap-2 rounded-md bg-black px-3 text-xs font-medium text-white transition-colors hover:bg-black/90"
        title="Integrated Draft Environment"
        onClick={() => requestWorkspacePanel('ide')}
      >
        <Columns3 aria-hidden="true" className="h-3 w-3" />
        IDE
      </button>
      <button
        type="button"
        className="flex h-8 w-full items-center gap-2 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        title={t('sessions.centralAgentTitle')}
        disabled={opening}
        onClick={() => void open()}
      >
        <span aria-hidden="true" className="h-3 w-3 shrink-0 bg-current" style={{ mask: "url(/logo-32.png) center / contain no-repeat" }} />
        {t('sessions.centralAgent')}
      </button>
      {error && <p className="px-1 pt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
