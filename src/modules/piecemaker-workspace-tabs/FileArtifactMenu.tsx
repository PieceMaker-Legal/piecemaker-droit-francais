import { LayoutGrid } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { createPortal } from 'react-dom';

import { authenticatedFetch } from '@/shared/api';

function filePath(menu: HTMLElement, root: HTMLElement) {
  const names: string[] = [];
  let node = menu.closest('.select-none');
  while (node && root.contains(node)) {
    const row = node.querySelector(':scope > .contents > .group');
    const name = row?.querySelector('.truncate')?.textContent;
    if (!name || (!names.length && row?.querySelector('.lucide-chevron-right'))) return null;
    names.unshift(name);
    node = node.parentElement?.closest('.select-none') ?? null;
  }
  return names.join('/');
}

export function FileArtifactMenu({ tree, projectId }: { tree: RefObject<HTMLDivElement>; projectId: string }) {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const root = tree.current;
    if (!root) return;
    const sync = () => setMenu(root.querySelector<HTMLElement>('.select-none > [role="menu"]'));
    const observer = new MutationObserver(sync);
    observer.observe(root, { subtree: true, childList: true });
    sync();
    return () => observer.disconnect();
  }, [tree]);
  const path = menu && tree.current && filePath(menu, tree.current);
  if (!menu || !path) return null;
  return createPortal(<AddArtifact key={path} path={path} projectId={projectId} />, menu);
}

function AddArtifact({ path, projectId }: { path: string; projectId: string }) {
  const [message, setMessage] = useState('');
  const add = async () => {
    setMessage('Ajout…');
    try {
      const response = await authenticatedFetch(`/api/piecemaker/artifacts/link?${new URLSearchParams({ projectId })}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path }),
      });
      if (!response.ok) throw new Error();
      setMessage('Ajouté aux artefacts');
    } catch {
      setMessage('Échec de l’ajout. Réessayer');
    }
  };
  return <button type="button" role="menuitem" disabled={message === 'Ajout…' || message === 'Ajouté aux artefacts'}
    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-accent focus:bg-accent" onClick={add}>
    <LayoutGrid className="h-4 w-4" />{message || 'Ajouter aux artefacts'}
  </button>;
}
