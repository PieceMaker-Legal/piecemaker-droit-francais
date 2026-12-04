import { useState } from 'react';
import { getCommentText } from '@eigenpal/docx-editor-core/utils/comments';
import type { Comment } from '@eigenpal/docx-editor-core/types/content';

import { CommentMarkdown } from '@/piecemaker/docx/CommentMarkdown';
import type { CommentQuestion } from '@/piecemaker/docx/commentQuestions';

type DocxCommentsTabProps = {
  comments: Comment[];
  providerLabel: string | null;
  askEnabled: boolean;
  onAskEnabledChange: (enabled: boolean) => void;
  questions: CommentQuestion[];
  partialAnswers: Record<string, string>;
  onSelect: (commentId: number) => void;
  onReply: (parent: Comment, text: string) => void;
  onResolve: (commentId: number) => void;
};

function Reply({ parent, onReply }: { parent: Comment; onReply: (parent: Comment, text: string) => void }) {
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    onReply(parent, text.trim());
    setText('');
  };
  return (
    <div className="mt-2 flex gap-1.5">
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); } }}
        rows={1}
        placeholder="Répondre…"
        aria-label="Répondre au commentaire"
        className="min-h-[32px] flex-1 resize-y rounded-md border border-border bg-background px-2 py-1 text-sm"
      />
      <button type="button" onClick={send} disabled={!text.trim()} className="rounded-md bg-primary px-2 text-xs text-primary-foreground disabled:opacity-50">Envoyer</button>
    </div>
  );
}

export function DocxCommentsTab({ comments, providerLabel, askEnabled, onAskEnabledChange, questions, partialAnswers, onSelect, onReply, onResolve }: DocxCommentsTabProps) {
  const threads = comments.filter((comment) => comment.parentId === undefined || comment.parentId === null);
  return (
    <div className="flex h-full min-h-0 flex-col">
      {providerLabel && (
        <label className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={askEnabled} onChange={(event) => onAskEnabledChange(event.target.checked)} />
          Envoyer mes commentaires à {providerLabel}
        </label>
      )}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {threads.length === 0 && <p className="text-center text-sm text-muted-foreground">Aucun commentaire. Sélectionnez du texte dans le document puis cliquez sur la bulle pour commenter.</p>}
        {threads.map((thread) => {
          const replies = comments.filter((comment) => comment.parentId === thread.id);
          const pending = questions.filter((question) => question.commentId === thread.id);
          return (
            <article key={thread.id} data-docx-comment={thread.id} className={`rounded-lg border border-border p-2.5 text-sm ${thread.done ? 'opacity-60' : ''}`}>
              <button type="button" onClick={() => onSelect(thread.id)} className="block w-full text-left" title="Voir dans le document">
                <strong className="text-xs">{thread.author || 'Inconnu'}</strong>
                <CommentMarkdown>{getCommentText(thread.content)}</CommentMarkdown>
              </button>
              {replies.map((reply) => (
                <div key={reply.id} className="mt-2 border-l-2 border-border pl-2">
                  <strong className="text-xs">{reply.author || 'Inconnu'}</strong>
                  <CommentMarkdown>{getCommentText(reply.content)}</CommentMarkdown>
                </div>
              ))}
              {pending.map((question) => (
                <div key={question.token} role="status" className="mt-2 border-l-2 border-primary pl-2 text-xs text-muted-foreground">
                  <strong>{question.providerLabel} répond…</strong>
                  {partialAnswers[question.token] && <CommentMarkdown>{partialAnswers[question.token]}</CommentMarkdown>}
                </div>
              ))}
              {!thread.done && <Reply parent={thread} onReply={onReply} />}
              {!thread.done && <button type="button" onClick={() => onResolve(thread.id)} className="mt-1.5 text-xs text-muted-foreground hover:text-foreground">Marquer comme résolu</button>}
            </article>
          );
        })}
      </div>
    </div>
  );
}
