import { createContext } from 'react';

export type IdeViewer = {
  target: HTMLElement | null;
  projectId: string;
  sessionId: string | null;
  visible: boolean;
  setPath: (path: string | null) => void;
};

export const IdeContext = createContext<IdeViewer | null>(null);
