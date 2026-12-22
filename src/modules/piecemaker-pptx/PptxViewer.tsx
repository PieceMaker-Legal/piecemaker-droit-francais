import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

import { api } from '@/shared/api';

const Slides = lazy(() => import('@/modules/piecemaker-pptx/Slides'));

type Props = {
  projectId: string;
  path: string;
  onClose: () => void;
  isSidebar?: boolean;
  fallback: ReactNode;
};

class RenderBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function Presentation({ projectId, path, onClose, isSidebar, fallback }: Props) {
  const [document, setDocument] = useState<Uint8Array | 'failed' | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function read() {
      try {
        const response = await api.readFileBlob(projectId, path, { signal });
        if (!response.ok) throw new Error();
        const bytes = await response.arrayBuffer();
        if (!signal.aborted) setDocument(new Uint8Array(bytes));
      } catch {
        if (!signal.aborted) setDocument('failed');
      }
    }
    void read();
    return () => controller.abort();
  }, [projectId, path]);

  if (document === 'failed') return fallback;
  const loading = <div role="status" className="p-4 text-sm">Ouverture de la présentation…</div>;
  return (
    <RenderBoundary fallback={fallback}>
      <section className={isSidebar ? 'flex h-full min-h-0 flex-col' : 'fixed inset-0 z-[9999] flex flex-col bg-background'}>
        <header className="flex items-center justify-between gap-2 border-b px-3 py-2 text-sm">
          <span className="truncate">{path.split(/[\\/]/).pop()}</span>
          <button type="button" aria-label="Fermer la présentation" onClick={onClose}><X size={16} /></button>
        </header>
        <div className="min-h-0 flex-1">
          <Suspense fallback={loading}>
            {document ? <Slides bytes={document} path={path} onFailure={() => setDocument('failed')} /> : loading}
          </Suspense>
        </div>
      </section>
    </RenderBoundary>
  );
}

export function PptxViewer(props: Props) {
  return <Presentation key={JSON.stringify([props.projectId, props.path])} {...props} />;
}
