import { createContext, type ReactNode } from 'react';

import type { IdeWeb } from '@/piecemaker/editor-tabs/useIdeWeb';

export type IdeChat = {
  review?: { active: boolean; tab: ReactNode; select: () => void; close: () => void };
  web?: IdeWeb | null;
  target: HTMLElement | null;
  sessionId: string | null;
  instance?: string;
  generation?: number;
};

export type IdeViewer = IdeChat & {
  parallel?: IdeChat;
  parallelFocused?: boolean;
  projectId: string;
  visible: boolean;
  setPath: (path: string | null) => void;
};

export const IdeContext = createContext<IdeViewer | null>(null);
