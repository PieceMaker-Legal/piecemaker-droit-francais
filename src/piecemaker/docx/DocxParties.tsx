import { useCallback, useState } from 'react';

import { PluginTabContent } from '@/modules/plugins';
import { useOptionalProjectMainState } from '@/piecemaker/projectState';
import { IdentityTab } from '@/piecemaker/editor-tabs/IdentityTab';
import { openInEditor, parseEditorPanel } from '@/piecemaker/editor-tabs/editorPanels';

export function DocxParties({ projectId }: { projectId?: string }) {
  const main = useOptionalProjectMainState();
  const [identity, setIdentity] = useState<string | null>(null);
  const openFile = useCallback((path: string) => {
    const panel = parseEditorPanel(path);
    if (panel?.kind === 'identity') setIdentity(panel.text);
    else openInEditor(path);
  }, []);
  if (!main?.selectedProject || main.selectedProject.projectId !== projectId) return null;
  if (identity) return <IdentityTab mode="open" text={identity} onClose={() => setIdentity(null)} />;
  return <div data-ide-dossier="parties" className="h-full min-w-0">
    <PluginTabContent pluginName="piecemaker-dossier" selectedProject={main.selectedProject} selectedSession={main.selectedSession}
      onOpenFileInEditor={openFile} />
  </div>;
}
