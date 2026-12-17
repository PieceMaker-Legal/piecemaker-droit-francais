import { createContext } from 'react';
import type { MutableRefObject } from 'react';

import type { IdeViewer } from '@/piecemaker/editor-tabs/IdeContext';

export const WorkspaceViewerContext = createContext<{
  ide?: IdeViewer;
  showDocument?: () => void;
  target: HTMLElement | null;
  tabsTarget: HTMLElement | null;
  register: (open: boolean) => void;
  closeRef?: MutableRefObject<(() => void) | null>;
  expanded: boolean;
  toggleExpand: () => void;
} | null>(null);
