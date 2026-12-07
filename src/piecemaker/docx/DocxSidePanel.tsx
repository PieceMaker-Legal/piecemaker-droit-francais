import type { ReactNode } from 'react';

export type DocxPanelTab = 'outline' | 'chat' | 'comments' | 'fiche' | 'sources' | 'proposals' | 'workflows';

const TABS: { id: DocxPanelTab; label: string }[] = [
  { id: 'comments', label: 'Commentaires' },
  { id: 'outline', label: 'Plan' },
  { id: 'chat', label: 'Chat' },
  { id: 'fiche', label: 'Fiche' },
  { id: 'sources', label: 'Sources' },
  { id: 'proposals', label: 'Propositions' },
  { id: 'workflows', label: 'Workflows' },
];

export function DocxSidePanel({ tab, onTab, counts, children }: { tab: DocxPanelTab; onTab: (tab: DocxPanelTab) => void; counts: Partial<Record<DocxPanelTab, number>>; children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-background" data-docx-side-panel>
      <div role="tablist" aria-label="Volet du document" className="flex shrink-0 flex-wrap gap-0.5 border-b border-border px-1.5 py-1">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => onTab(id)}
            className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs ${tab === id ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground hover:bg-muted/60'}`}
          >
            {label}
            {Boolean(counts[id]) && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground">{counts[id]}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 overflow-auto">{children}</div>
    </div>
  );
}
