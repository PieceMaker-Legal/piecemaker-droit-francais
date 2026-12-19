import { BookOpen, ListTree, MessageSquare, MessageSquareText, Workflow, type LucideIcon } from 'lucide-react';
import { Fragment } from 'react';
import type { ReactNode } from 'react';

import type { IdeViewer } from '@/piecemaker/editor-tabs/IdeContext';
import { IdeTab } from '@/piecemaker/editor-tabs/IdeTab';
import { WebTab } from '@/piecemaker/editor-tabs/IdeWeb';

export type DocxPanelTab = 'outline' | 'chat' | 'comments' | 'fiche' | 'sources' | 'workflows';

const TABS: { id: DocxPanelTab; label: string; icon?: LucideIcon; plugin?: string }[] = [
  { id: 'comments', label: 'Commentaires', icon: MessageSquareText },
  { id: 'outline', label: 'Plan', icon: ListTree },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'fiche', label: 'Parties', plugin: 'piecemaker-dossier' },
  { id: 'sources', label: 'Sources', icon: BookOpen },
  { id: 'workflows', label: 'Workflows', icon: Workflow },
];

export function DocxSidePanel({ tab, ide, onTab, counts, children }: { ide?: IdeViewer | null; tab: DocxPanelTab; onTab: (tab: DocxPanelTab) => void; counts: Partial<Record<DocxPanelTab, number>>; children: ReactNode }) {
  const { web, review } = ide ?? {};
  const selected = web?.active ? 'web' : review?.active ? 'review' : tab;
  return (
    <div className="flex h-full min-h-0 flex-col bg-background" data-docx-side-panel data-tab={selected}>
      <div role="tablist" aria-label="Volet du document" className="flex shrink-0 flex-wrap gap-0.5 border-b border-border px-1.5 py-1">
        {TABS.map(({ id, label, icon, plugin }) => (
          <Fragment key={id}>
            <IdeTab label={label} icon={icon} plugin={plugin} selected={selected === id} count={counts[id]} onSelect={() => onTab(id)} />
            {id === 'chat' && review?.tab}
            {id === 'chat' && web && <WebTab web={web} />}
          </Fragment>
        ))}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 overflow-auto">{children}</div>
    </div>
  );
}
