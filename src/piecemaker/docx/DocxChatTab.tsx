import { useContext, useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';

import { useOptionalProjectMainState } from '@/modules/project-workspace/context/ProjectsStateContext';
import { askOpenChat, DocxChatInstanceContext } from '@/piecemaker/chat/useDocxCommentQuestions';
import { forkSideConversation } from '@/piecemaker/chat/sideConversation';
import { SessionTab } from '@/piecemaker/editor-tabs/SessionTab';
import { ChatInterface } from '@/modules/chat';
import { useProjectMainState } from '@/modules/project-workspace/context/ProjectsStateContext';
import { openInEditor } from '@/piecemaker/editor-tabs/editorPanels';
import { useUiPreferences } from '@/shared/context/UiPreferencesContext';
import { DOCX_CITED_EVENT } from '@/modules/piecemaker-chat-picks/chatPickComposer';
import { useWebSocket } from '@/shared/context/WebSocketContext';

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

/** A brand-new chat in the pane, for a dossier whose main chat has no conversation yet. */
export function NewPanelChat({ onEstablished }: { onEstablished: (id: string) => void }) {
  const { selectedProject, openSettings } = useProjectMainState();
  const { ws, sendMessage } = useWebSocket();
  const { showRawParameters, showThinking, sendByCtrlEnter } = useUiPreferences();
  return (
    <ChatInterface
      isActive
      selectedProject={selectedProject}
      selectedSession={null}
      ws={ws}
      sendMessage={sendMessage}
      onFileOpen={(filePath) => { openInEditor(filePath); }}
      onNavigateToSession={onEstablished}
      onShowSettings={openSettings}
      showRawParameters={showRawParameters}
      showThinking={showThinking}
      sendByCtrlEnter={sendByCtrlEnter}
    />
  );
}

type DocxChatProps = { projectId: string; path: string; demande?: string | null; onDemandeEnvoyee?: () => void };

export function DocxChatTab(props: DocxChatProps) {
  const instanceId = useId();
  return (
    <DocxChatInstanceContext.Provider value={instanceId}>
      <DocxChatContent {...props} />
    </DocxChatInstanceContext.Provider>
  );
}

function DocxChatContent({ projectId, path, demande = null, onDemandeEnvoyee }: DocxChatProps) {
  const instanceId = useContext(DocxChatInstanceContext);
  const mainState = useOptionalProjectMainState();
  const mainSession = mainState?.selectedSession?.__projectId === projectId ? mainState.selectedSession.id : null;
  const [sessionId, setSessionId] = useState(() => storedSession(projectId, path));
  const [needsCitation, setNeedsCitation] = useState(!sessionId);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = container.current;
    const cited = () => setNeedsCitation(false);
    element?.addEventListener(DOCX_CITED_EVENT, cited);
    return () => element?.removeEventListener(DOCX_CITED_EVENT, cited);
  }, [sessionId, mainSession]);
  const [status, setStatus] = useState<'idle' | 'starting' | 'failed'>('idle');
  const demandeEnvoyee = useRef<string | null>(null);

  const start = async () => {
    if (!mainSession) return;
    setStatus('starting');
    try {
      const id = await forkSideConversation(mainSession);
      storeSession(projectId, path, id);
      setNeedsCitation(true);
      setSessionId(id);
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  useEffect(() => {
    if (demande && !sessionId && status === 'idle') void start();
    if (!demande) {
      demandeEnvoyee.current = null;
      return undefined;
    }
    if (demandeEnvoyee.current === demande || (!sessionId && mainSession)) return undefined;
    const timer = window.setInterval(() => {
      if (!askOpenChat(projectId, sessionId, demande, instanceId)) return;
      window.clearInterval(timer);
      demandeEnvoyee.current = demande;
      onDemandeEnvoyee?.();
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
    setNeedsCitation(true);
    setSessionId(null);
  };

  const handleNewConversation = (event: KeyboardEvent<HTMLDivElement> | FormEvent<HTMLDivElement>) => {
    if ('key' in event && (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing)) return;
    const target = event.target;
    const field = target instanceof HTMLFormElement ? target.querySelector('textarea[data-slot="prompt-input-textarea"]') : target;
    if (!(field instanceof HTMLTextAreaElement) || !field.matches('textarea[data-slot="prompt-input-textarea"]')) return;
    const command = field.value.trim();
    if (command !== '/new' && command !== '/clear') return;
    event.preventDefault();
    event.stopPropagation();
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, '');
    field.dispatchEvent(new Event('input', { bubbles: true }));
    if (!mainSession) forget();
    else if (status !== 'starting') void start();
  };

  if (sessionId || !mainSession) {
    return (
      <div ref={container} className="h-full min-h-0" data-chat-picks-target data-docx-path={needsCitation ? path : undefined}
        onKeyDownCapture={handleNewConversation} onSubmitCapture={handleNewConversation}>
        {status === 'failed' && <p role="alert" className="text-destructive">La conversation n’a pas pu démarrer.</p>}
        {sessionId ? <SessionTab key={sessionId} id={sessionId} onNavigateToSession={follow} /> : <NewPanelChat onEstablished={follow} />}
      </div>
    );
  }

  return (
    <div ref={container} className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
      <p>Discutez de ce document. La conversation reprend le contexte du chat du dossier.</p>
      <button type="button" disabled={status === 'starting'} onClick={() => { void start(); }} className="rounded-md bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-60">
        {status === 'starting' ? 'Démarrage…' : 'Démarrer la conversation'}
      </button>
      {status === 'failed' && <p role="alert" className="text-destructive">La conversation n’a pas pu démarrer.</p>}
    </div>
  );
}
