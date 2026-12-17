import { createContext } from 'react';

import type { IdeWeb } from '@/piecemaker/editor-tabs/useIdeWeb';

export type IdeViewer = {
  web?: IdeWeb | null;
  target: HTMLElement | null;
  projectId: string;
  sessionId: string | null;
  visible: boolean;
  setPath: (path: string | null) => void;
};

export const IdeContext = createContext<IdeViewer | null>(null);
