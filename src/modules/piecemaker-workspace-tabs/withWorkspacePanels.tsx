import { lazy, Suspense, type ComponentType, type Dispatch, type SetStateAction } from 'react';

import type { AppTab, Project, ProjectSession, SettingsMainTab } from '@/shared/types';

const WorkspacePanelsBody = lazy(() => import('@/modules/piecemaker-workspace-tabs/WorkspacePanels'));

export type WorkspaceProps = {
  newSessionTrigger?: number;
  activeTab: AppTab;
  setActiveTab: Dispatch<SetStateAction<AppTab>>;
  selectedProject: Project | null;
  selectedSession: ProjectSession | null;
  isMobile: boolean;
  isLoading: boolean;
  onShowSettings: (tab?: SettingsMainTab) => void;
  onProjectSelect: (project: Project) => void;
  onProjectsRefresh: () => void;
  onMenuClick?: () => void;
};

export type NestedProps = {
  nested?: boolean;
  onPanelsChange?: (open: boolean) => void;
};

export function withWorkspacePanels<Props extends WorkspaceProps>(Workspace: ComponentType<Props>) {
  return function WorkspacePanelsHost(props: Props & NestedProps) {
    return (
      <Suspense fallback={<Workspace {...props} />}>
        <WorkspacePanelsBody {...props} Workspace={Workspace} />
      </Suspense>
    );
  };
}
