import { Folder, MessageSquare, PanelRight, type LucideIcon } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Dispatch, KeyboardEvent, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';

import { PluginIcon, usePlugins } from '@/modules/plugins';
import { useCloseWorkspacePanel, useIsAgentSession, useOpenWorkspacePanels } from '@/modules/piecemaker-workspace-tabs/context/WorkspacePanelsContext';
import { WorkspaceMoreMenu } from '@/modules/piecemaker-workspace-tabs/WorkspaceMoreMenu';
import type { AppTab } from '@/shared/types';
import { Pill, PillBar, Tooltip } from '@/shared/ui';
import { cn } from '@/shared/utils';
import '@/modules/piecemaker-workspace-tabs/workspaceIconTabs.css';

type WorkspaceIconTabsProps = {
  activeTab: AppTab;
  setActiveTab: Dispatch<SetStateAction<AppTab>>;
  shouldShowTasksTab: boolean;
  shouldShowBrowserTab: boolean;
};

const FIRST_PLUGINS = ['piecemaker-dossier', 'piecemaker-tabular-review'];

function pluginMenuIcon(plugin: { name: string; icon: string }) {
  const PluginMenuIcon = ({ className }: { className?: string }) => (
    <PluginIcon pluginName={plugin.name} iconFile={plugin.icon} className={cn(className, 'flex items-center justify-center [&>svg]:h-full [&>svg]:w-full')} />
  );
  return PluginMenuIcon as unknown as LucideIcon;
}

function pluginTab<Plugin extends { name: string; displayName: string }>(plugin: Plugin) {
  return { id: `plugin:${plugin.name}` as AppTab, label: plugin.displayName, icon: null, plugin };
}

export function WorkspaceIconTabs({ activeTab, setActiveTab }: WorkspaceIconTabsProps) {
  const { t } = useTranslation();
  const { plugins } = usePlugins();
  const openPanels = useOpenWorkspacePanels();
  const closePanel = useCloseWorkspacePanel();
  const isAgentSession = useIsAgentSession();
  const agentLabel = t('tabs.agent', { defaultValue: 'PieceMaker Agent' });
  const isSelected = (id: AppTab) => id === activeTab || Boolean(openPanels?.includes(id));
  const containerRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const tabs = [
    { id: 'chat' as AppTab, label: t('tabs.chat'), icon: MessageSquare },
    { id: 'files' as AppTab, label: t('tabs.files'), icon: Folder },
    ...FIRST_PLUGINS.flatMap((name) => plugins.filter((plugin) => plugin.enabled && plugin.name === name)).map(pluginTab),
    ...plugins.filter((plugin) => plugin.enabled && ![...FIRST_PLUGINS, 'piecemaker-library'].includes(plugin.name)).map(pluginTab),
    ...plugins.filter((plugin) => plugin.enabled && plugin.name === 'piecemaker-library').map(pluginTab),
  ];

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => setAvailableWidth(container.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const capacity = Math.max(0, Math.floor((availableWidth - 8 + 2) / 36) - (isAgentSession ? 1 : 0));
  const visibleCount = Math.min(tabs.length, Math.max(0, capacity - 1));
  const visibleTabs = tabs.slice(0, visibleCount);
  const active = tabs.find((tab) => tab.id === activeTab);
  if (active && visibleCount > 0 && !visibleTabs.includes(active)) visibleTabs[visibleCount - 1] = active;
  const overflowTabs = tabs.filter((tab) => !visibleTabs.includes(tab));

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const buttons = Array.from(containerRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
    const index = buttons.indexOf(event.currentTarget);
    const next = event.key === 'ArrowRight' ? (index + 1) % buttons.length
      : event.key === 'ArrowLeft' ? (index - 1 + buttons.length) % buttons.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    buttons[next]?.focus();
    buttons[next]?.click();
  };

  return (
    <div ref={containerRef} className="piecemaker-workspace-icon-tabs">
      <PillBar role="tablist" aria-multiselectable={Boolean(openPanels)} aria-label={t('tabs.views', { defaultValue: 'Workspace views' })} className="border border-border/40 bg-muted/50 shadow-inner shadow-black/[0.025] dark:shadow-black/10">
        {visibleTabs.map((tab) => (
          <Tooltip key={tab.id} content={tab.label} position="bottom">
            <Pill
              isActive={isSelected(tab.id)}
              role="tab"
              aria-label={tab.label}
              aria-selected={isSelected(tab.id)}
              tabIndex={tab.id === activeTab ? 0 : -1}
              onClick={() => closePanel && openPanels?.includes(tab.id) ? closePanel(tab.id) : setActiveTab(tab.id)}
              onKeyDown={handleKeyDown}
              className="piecemaker-workspace-icon-tab"
            >
              {tab.icon ? <tab.icon strokeWidth={tab.id === activeTab ? 2.2 : 1.8} /> : 'plugin' in tab && <PluginIcon pluginName={tab.plugin.name} iconFile={tab.plugin.icon} className="h-3.5 w-3.5 [&>svg]:h-full [&>svg]:w-full" />}
            </Pill>
          </Tooltip>
        ))}
        <WorkspaceMoreMenu
          triggerClassName="piecemaker-workspace-icon-tab"
          items={overflowTabs.map((tab) => ({ key: tab.id, label: tab.label, icon: 'plugin' in tab ? pluginMenuIcon(tab.plugin) : tab.icon ?? undefined, onSelect: () => setActiveTab(tab.id) }))}
        />
        {isAgentSession && (
          <Tooltip content={agentLabel} position="bottom">
            <Pill
              isActive={isSelected('agent')}
              role="tab"
              aria-label={agentLabel}
              aria-selected={isSelected('agent')}
              tabIndex={-1}
              onClick={() => closePanel && openPanels?.includes('agent') ? closePanel('agent') : setActiveTab('agent')}
              onKeyDown={handleKeyDown}
              className="piecemaker-workspace-icon-tab"
            >
              <PanelRight strokeWidth={isSelected('agent') ? 2.2 : 1.8} />
            </Pill>
          </Tooltip>
        )}
      </PillBar>
    </div>
  );
}
