import { useEffect, useRef, useState } from 'react';

import { DocxChatInstanceContext } from '@/piecemaker/chat/useDocxCommentQuestions';
import { SessionTab } from '@/piecemaker/editor-tabs/SessionTab';
import { api } from '@/shared/api';
import { readSelectedProvider } from '@/shared/selectedProvider';

async function startSession(projectPath: string) {
  const response = await api.providers.createSession({ projectPath, provider: readSelectedProvider() });
  const id = response.ok && (await response.json()).data?.sessionId;
  if (typeof id !== 'string' || !id) throw new Error('Session indisponible');
  return id;
}

export default function SecondChat({ instance, projectPath, session, onSession }: {
  instance: string;
  projectPath: string;
  session: string | null;
  onSession: (id: string) => void;
}) {
  const request = useRef<Promise<string> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (session) return;
    let active = true;
    request.current ??= startSession(projectPath);
    request.current.then((id) => { if (active) onSession(id); }, () => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [session, projectPath, onSession]);
  if (!session) return <p role="status" className="p-3 text-sm text-muted-foreground">
    {failed ? 'Impossible de créer la conversation. Cliquez sur + pour réessayer.' : 'Ouverture de la conversation…'}
  </p>;
  return <DocxChatInstanceContext.Provider value={instance}>
    <SessionTab key={session} id={session} onNavigateToSession={onSession} />
  </DocxChatInstanceContext.Provider>;
}
