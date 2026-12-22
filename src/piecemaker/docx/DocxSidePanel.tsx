import { BookOpen, LayoutDashboard, ListTree, MessageSquareText, Plus, Scale, Workflow, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import type { IdeChat } from '@/piecemaker/editor-tabs/IdeContext';
import { IdeTab } from '@/piecemaker/editor-tabs/IdeTab';
import { WebTab } from '@/piecemaker/editor-tabs/IdeWeb';
import type { LLMProvider } from '@/shared/types';
import { ActionMenu, LLMProviderLogo } from '@/shared/ui';

export type DocxPanelTab = 'outline' | 'chat' | 'comments' | 'fiche' | 'sources' | 'workflows' | 'custom';

type OptionalTab = Exclude<DocxPanelTab, 'chat'>;

/** The tabs the "+" button offers; the chat is always there, leftmost. */
const TABS: { id: OptionalTab; label: string; icon?: LucideIcon; menuIcon: LucideIcon; plugin?: string }[] = [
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
  if (tab !== 'chat' && !pinned.includes(tab)) setPinned([...pinned, tab]);
  const open = (id: OptionalTab) => {
    if (!pinned.includes(id)) setPinned([...pinned, id]);
    onTab(id);
  };
  const close = (id: OptionalTab) => {
    setPinned(pinned.filter((entry) => entry !== id));
    if (tab === id) onTab('chat');
  };
  const available = TABS.filter(({ id }) => !pinned.includes(id) && id !== tab);
  return (
    <div className="flex h-full min-h-0 flex-col bg-background" data-docx-side-panel data-tab={selected}>
      <div className="flex shrink-0 items-center gap-0.5 border-b border-border px-1.5 py-1">
        <div role="tablist" aria-label="Volet du document" className="flex min-w-0 flex-nowrap items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          <IdeTab label="Chat" logo={<LLMProviderLogo provider={provider} className="h-3.5 w-3.5" />} selected={selected === 'chat'} onSelect={() => onTab('chat')} />
          {review?.tab}
          {web && <WebTab web={web} />}
          {TABS.filter(({ id }) => pinned.includes(id) || id === tab).map(({ id, label, icon, plugin }) => (
            <IdeTab key={id} label={label} icon={icon} plugin={plugin} selected={selected === id} count={counts[id]} onSelect={() => onTab(id)} onClose={() => close(id)} />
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
            label: counts[id] ? `${label} (${counts[id]})` : label,
            description: id === 'custom' ? 'Affiche l’artefact enregistré comme vue du projet' : undefined,
            icon: menuIcon,
            onSelect: () => open(id),
          }))}
        />}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 overflow-auto">{children}</div>
    </div>
  );
}
