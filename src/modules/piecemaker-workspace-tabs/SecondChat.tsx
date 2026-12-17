import { Plus, X } from 'lucide-react';
import { useId, useState } from 'react';

import { DocxChatInstanceContext } from '@/piecemaker/chat/useDocxCommentQuestions';
import { NewPanelChat } from '@/piecemaker/docx/DocxChatTab';
import { SessionTab } from '@/piecemaker/editor-tabs/SessionTab';

export default function SecondChat({ onClose }: { onClose: () => void }) {
  const instance = useId();
  const [session, setSession] = useState<string | null>(null);
  return <DocxChatInstanceContext.Provider value={instance}>
    <section className="flex min-w-0 flex-1 flex-col border-l" aria-label="Conversation parallèle">
      <header className="flex h-[42px] shrink-0 items-center justify-between border-b px-3 text-[13px] font-medium">
        Conversation parallèle
        <div className="pm-chat-buttons">
          {session && <button type="button" aria-label="Nouvelle conversation parallèle" onClick={() => setSession(null)}><Plus /></button>}
          <button type="button" aria-label="Fermer la conversation parallèle" onClick={onClose}><X /></button>
        </div>
      </header>
      <div className="min-h-0 flex-1">
        {session ? <SessionTab key={session} id={session} onNavigateToSession={setSession} /> : <NewPanelChat onEstablished={setSession} />}
      </div>
    </section>
  </DocxChatInstanceContext.Provider>;
}
