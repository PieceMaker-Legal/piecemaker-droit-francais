import { useState } from 'react';
import type { MouseEvent } from 'react';

export type IdeWeb = { url: URL | null; query: string | null; active: boolean; select: (active: boolean) => void; open: (input: string) => void; close: () => void };

const ADDRESS = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]\S*)?$/i;

export function readWebInput(input: string): URL | string | null {
  const text = input.trim();
  if (!text) return null;
  const href = /^https?:\/\//i.test(text) ? text : ADDRESS.test(text) ? `https://${text}` : null;
  if (!href || !URL.canParse(href)) return text;
  const url = new URL(href);
  return url.origin === location.origin || url.username || url.password ? null : url;
}

export function useIdeWeb(enabled: boolean, projectId?: string) {
  const [page, setPage] = useState<{ url: URL | null; query: string | null; projectId?: string } | null>(null);
  const [active, select] = useState(false);
  if (page && (!enabled || page.projectId !== projectId)) {
    setPage(null);
    select(false);
  }

  const open = (input: string) => {
    const target = readWebInput(input);
    if (!target) return;
    setPage(typeof target === 'string' ? { url: null, query: target, projectId } : { url: target, query: null, projectId });
    select(true);
  };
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
    setPage({ url: next, query: null, projectId });
    select(true);
  };
  const web: IdeWeb | null = enabled ? { url: page?.url ?? null, query: page?.query ?? null, active, select, open, close: () => { setPage(null); select(false); } } : null;
  return { web, capture };
}
