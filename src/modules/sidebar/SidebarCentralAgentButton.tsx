import { Columns3 } from 'lucide-react';
import { useState } from 'react';
import type { TFunction } from 'i18next';

import { agentApi, requestWorkspacePanel } from '@/modules/piecemaker-workspace-tabs';
import type { SessionWithProvider } from '@/shared/types';

type SidebarCentralAgentButtonProps = {
  onSessionSelect: (session: SessionWithProvider, projectId: string) => void;
  t: TFunction;
};

/** Rendered by SidebarProjectList above every folder: opens the central agent, which coordinates threads across the folders the user chose. */
export default function SidebarCentralAgentButton({ onSessionSelect, t }: SidebarCentralAgentButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const open = async () => {
    setOpening(true);
    setError(null);
    try {
      const { sessionId, provider, projectId } = await agentApi.openCentral();
      onSessionSelect({ id: sessionId, summary: t('sessions.centralAgent'), __projectId: projectId ?? undefined, __provider: provider ?? 'claude' }, projectId ?? '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="px-3 pb-2 pt-1 md:px-0">
      <button
        type="button"
        className="mb-2 flex h-8 w-full items-center gap-2 rounded-md bg-muted px-3 text-xs font-medium transition-colors hover:bg-accent"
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
