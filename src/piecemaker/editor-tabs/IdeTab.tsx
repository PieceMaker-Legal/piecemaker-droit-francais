import { X, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { PluginIcon } from '@/modules/plugins';
import { Tooltip } from '@/shared/ui';

export function IdeTab({ label, icon: Icon, logo, plugin, selected, count, onSelect, onClose }: { label: string; icon?: LucideIcon; logo?: ReactNode; plugin?: string; selected: boolean; count?: number; onSelect: () => void; onClose?: () => void }) {
  const tab = (
    <Tooltip content={label} position="bottom">
      <button
        type="button"
        role="tab"
        aria-label={count ? `${label} ${count}` : label}
        aria-selected={selected}
        onClick={onSelect}
        className={`flex h-8 min-w-[34px] shrink-0 items-center justify-center gap-1 rounded-md px-2 ${onClose ? 'pr-5' : ''} ${selected ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60'}`}
      >
        {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={selected ? 2.2 : 1.8} />}
        {logo}
        {plugin && <PluginIcon pluginName={plugin} iconFile="icon.svg" className="h-3.5 w-3.5 [&>svg]:h-full [&>svg]:w-full" />}
        {Boolean(count) && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground">{count}</span>}
      </button>
    </Tooltip>
  );
  if (!onClose) return tab;
  return (
    <span className="group relative inline-flex shrink-0" data-closable-tab>
      {tab}
      <button
        type="button"
        aria-label={`Fermer l’onglet ${label}`}
        title={`Fermer l’onglet ${label}`}
        onClick={onClose}
        className={`absolute right-0.5 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-muted-foreground/20 hover:text-foreground focus-visible:opacity-100 ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
