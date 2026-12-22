import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { PluginIcon } from '@/modules/plugins';
import { Tooltip } from '@/shared/ui';

export function IdeTab({ label, icon: Icon, logo, plugin, selected, count, onSelect }: { label: string; icon?: LucideIcon; logo?: ReactNode; plugin?: string; selected: boolean; count?: number; onSelect: () => void }) {
  return (
    <Tooltip content={label} position="bottom">
      <button
        type="button"
        role="tab"
        aria-label={count ? `${label} ${count}` : label}
        aria-selected={selected}
        onClick={onSelect}
        className={`flex h-8 min-w-[34px] items-center justify-center gap-1 rounded-md px-2 ${selected ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted/60'}`}
      >
        {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={selected ? 2.2 : 1.8} />}
        {logo}
        {plugin && <PluginIcon pluginName={plugin} iconFile="icon.svg" className="h-3.5 w-3.5 [&>svg]:h-full [&>svg]:w-full" />}
        {Boolean(count) && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground">{count}</span>}
      </button>
    </Tooltip>
  );
}
