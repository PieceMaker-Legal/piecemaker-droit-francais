import { useState } from 'react';
import type { MouseEvent } from 'react';

export type IdeWeb = { url: URL; active: boolean; select: (active: boolean) => void; close: () => void };

export function useIdeWeb(enabled: boolean, projectId?: string) {
  const [page, setPage] = useState<{ url: URL; projectId?: string } | null>(null);
  const [active, select] = useState(false);
  if (page && (!enabled || page.projectId !== projectId)) setPage(null);

  const capture = (event: MouseEvent<HTMLElement>) => {
    if (!enabled || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || link.closest('[data-ide-web]')) return;
    const href = link.getAttribute('href')?.trim();
    if (!href || !/^https?:\/\//i.test(href) || !URL.canParse(href)) return;
    const next = new URL(href);
    if (next.origin === location.origin || next.username || next.password) return;
    event.preventDefault();
    event.stopPropagation();
    setPage({ url: next, projectId });
    select(true);
  };
  const web = page ? { url: page.url, active, select, close: () => setPage(null) } : null;
  return { web, capture };
}
