import type { AppTab } from '@/shared/types';

export const OPEN_PANEL_EVENT = 'piecemaker:open-panel';

export function requestWorkspacePanel(tab: AppTab | 'ide') {
  window.dispatchEvent(new CustomEvent(OPEN_PANEL_EVENT, { detail: { tab } }));
}
