import { BookOpen, LayoutDashboard, ListTree, MessageSquareText, Plus, Scale, Table2, Workflow, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import type { IdeChat } from '@/piecemaker/editor-tabs/IdeContext';
import { IdeTab } from '@/piecemaker/editor-tabs/IdeTab';
import { WebTab } from '@/piecemaker/editor-tabs/IdeWeb';
import type { LLMProvider } from '@/shared/types';
import { ActionMenu, LLMProviderLogo } from '@/shared/ui';

export type DocxPanelTab = 'outline' | 'chat' | 'comments' | 'fiche' | 'sources' | 'workflows' | 'custom';

type OptionalTab = Exclude<DocxPanelTab, 'chat'> | 'review';

/** The tabs the "+" button offers; the chat is always there, leftmost. */
const TABS: { id: OptionalTab; label: string; icon?: LucideIcon; menuIcon: LucideIcon; plugin?: string }[] = [
  { id: 'review', label: 'Tabular Review', plugin: 'piecemaker-tabular-review', menuIcon: Table2 },
  { id: 'comments', label: 'Commentaires', icon: MessageSquareText, menuIcon: MessageSquareText },
  { id: 'outline', label: 'Plan', icon: ListTree, menuIcon: ListTree },
  { id: 'fiche', label: 'Parties', plugin: 'piecemaker-dossier', menuIcon: Scale },
  { id: 'sources', label: 'Sources', icon: BookOpen, menuIcon: BookOpen },
  { id: 'workflows', label: 'Workflows', icon: Workflow, menuIcon: Workflow },
  { id: 'custom', label: 'Vue personnalisée', icon: LayoutDashboard, menuIcon: LayoutDashboard },
];

const STORAGE_KEY = 'piecemaker-docx-panel-tabs';

function readPinned(): OptionalTab[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? TABS.map(({ id }) => id).filter((id) => stored.includes(id)) : [];
  } catch {
    return [];
  }
}

function writePinned(tabs: OptionalTab[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tabs));
  } catch {
    // Storage may be unavailable; the tabs then last for the session only.
  }
}

export function DocxSidePanel({ tab, ide, provider, onTab, counts, children }: { ide?: IdeChat | null; tab: DocxPanelTab; provider?: LLMProvider | string | null; onTab: (tab: DocxPanelTab) => void; counts: Partial<Record<DocxPanelTab, number>>; children: ReactNode }) {
  const { web, review } = ide ?? {};
  const selected = web?.active ? 'web' : review?.active ? 'review' : tab;
  const [pinned, setPinned] = useState<OptionalTab[]>(readPinned);
  useEffect(() => writePinned(pinned), [pinned]);
  // A tab opened by the document itself (a comment answered, a source clicked)
  // becomes a fixed tab, as if it had been picked from the "+" menu.
  if (selected !== 'chat' && selected !== 'web' && !pinned.includes(selected)) setPinned([...pinned, selected]);
  const select = (id: OptionalTab) => id === 'review' ? review?.select() : onTab(id);
  const open = (id: OptionalTab) => {
    if (!pinned.includes(id)) setPinned([...pinned, id]);
    select(id);
  };
  const close = (id: OptionalTab) => {
    setPinned(pinned.filter((entry) => entry !== id));
    if (selected === id) onTab('chat');
  };
  const tabs = TABS.filter(({ id }) => id !== 'review' || review);
  const available = tabs.filter(({ id }) => !pinned.includes(id));
  return (
    <div className="flex h-full min-h-0 flex-col bg-background" data-docx-side-panel data-tab={selected}>
      <div className="flex shrink-0 items-center gap-0.5 border-b border-border px-1.5 py-1">
        <div role="tablist" aria-label="Volet du document" className="flex min-w-0 flex-nowrap items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          <IdeTab label="Chat" logo={<LLMProviderLogo provider={provider} className="h-3.5 w-3.5" />} selected={selected === 'chat'} onSelect={() => onTab('chat')} />
          {web && <WebTab web={web} />}
          {tabs.filter(({ id }) => pinned.includes(id)).map(({ id, label, icon, plugin }) => (
            <IdeTab key={id} label={label} icon={icon} plugin={plugin} selected={selected === id} count={id === 'review' ? undefined : counts[id]} onSelect={() => select(id)} onClose={() => close(id)} />
          ))}
        </div>
        {available.length > 0 && <ActionMenu
          label="Ajouter un onglet"
          icon={Plus}
          iconOnly
          portal
          variant="ghost"
          size="icon"
          triggerClassName="h-8 w-8 shrink-0 text-muted-foreground"
          items={available.map(({ id, label, menuIcon }) => ({
            key: id,
            label: id !== 'review' && counts[id] ? `${label} (${counts[id]})` : label,
            description: id === 'custom' ? 'Affiche l’artefact de votre choix' : undefined,
            icon: menuIcon,
            onSelect: () => open(id),
          }))}
        />}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 overflow-auto">{children}</div>
    </div>
  );
}
