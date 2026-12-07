import { useEffect, useState } from 'react';

import { useOptionalProjectMainState } from '@/modules/project-workspace/context/ProjectsStateContext';
import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import { forkSideConversation } from '@/piecemaker/chat/sideConversation';
import { SessionTab } from '@/piecemaker/editor-tabs/SessionTab';

const storageKey = (projectId: string, path: string) => `piecemaker:docx-chat:${projectId}:${path}`;

function storedSession(projectId: string, path: string): string | null {
  try { return window.localStorage.getItem(storageKey(projectId, path)); } catch { return null; }
}

function storeSession(projectId: string, path: string, id: string | null) {
  try {
    if (id) window.localStorage.setItem(storageKey(projectId, path), id);
    else window.localStorage.removeItem(storageKey(projectId, path));
  } catch {
    return;
  }
}

const ESSAI_DEMANDE_MS = 300;

export function DocxChatTab({ projectId, path, demande = null, onDemandeEnvoyee }: { projectId: string; path: string; demande?: string | null; onDemandeEnvoyee?: () => void }) {
  const mainState = useOptionalProjectMainState();
  const mainSession = mainState?.selectedSession?.__projectId === projectId ? mainState.selectedSession.id : null;
  const [sessionId, setSessionId] = useState(() => storedSession(projectId, path));
  const [status, setStatus] = useState<'idle' | 'starting' | 'failed'>('idle');

  const start = async () => {
    if (!mainSession) return;
    setStatus('starting');
    try {
      const id = await forkSideConversation(mainSession);
      storeSession(projectId, path, id);
      setSessionId(id);
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  useEffect(() => {
    if (demande && !sessionId && status === 'idle') void start();
    if (!demande || !sessionId) return undefined;
    const timer = window.setInterval(() => {
      if (askOpenChat(projectId, sessionId, demande)) onDemandeEnvoyee?.();
    }, ESSAI_DEMANDE_MS);
    return () => window.clearInterval(timer);
  });

  // A model switch hands the conversation off to a new session: follow it here.
  const follow = (id: string) => {
    storeSession(projectId, path, id);
    setSessionId(id);
  };

  const forget = () => {
    storeSession(projectId, path, null);
    setSessionId(null);
  };

  if (sessionId) {
    return (
      <div className="flex h-full min-h-0 flex-col" data-chat-picks-target>
        <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-1.5 text-xs text-muted-foreground">
          <span>Sélectionnez du texte : il s’ajoute à votre message.</span>
          <button type="button" onClick={forget} className="rounded px-1.5 py-0.5 hover:bg-muted hover:text-foreground">Nouvelle</button>
        </div>
        <div className="min-h-0 flex-1"><SessionTab id={sessionId} onNavigateToSession={follow} /></div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
      {mainSession ? (
        <>
          <p>Discutez de ce document. La conversation reprend le contexte du chat du dossier.</p>
          <button type="button" disabled={status === 'starting'} onClick={() => { void start(); }} className="rounded-md bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-60">
            {status === 'starting' ? 'Démarrage…' : 'Démarrer la conversation'}
          </button>
          {status === 'failed' && <p role="alert" className="text-destructive">La conversation n’a pas pu démarrer.</p>}
        </>
      ) : <p>Ouvrez d’abord une conversation dans le chat du dossier. Ce volet en reprend le contexte.</p>}
    </div>
  );
}
