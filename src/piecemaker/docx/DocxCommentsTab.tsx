import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Comment } from '@eigenpal/docx-editor-core/types/content';

import type { DocxCommentChoice } from '@piecemaker/docx-review';
import type { ProviderModelOption } from '@/shared/types';
import ComposerModelMenu from '@/modules/chat/composer/ComposerModelMenu';
import { CommentAuthor } from '@/piecemaker/docx/CommentAuthorLogo';
import { CommentMarkdown } from '@/piecemaker/docx/CommentMarkdown';
import type { CommentQuestion } from '@/piecemaker/docx/commentQuestions';
import { commentDisplayText, getCommentText } from '@/piecemaker/docx/commentChoices';

// The comment picker offers the model only: reasoning effort stays the chat's.
const NO_EFFORT: never[] = [];
const ignoreEffort = () => undefined;

type DocxCommentsTabProps = {
  comments: Comment[];
  providerLabel: string | null;
  /** Model shown in the picker: the one picked here, else the chat's. */
  model?: string;
  modelOptions?: ProviderModelOption[];
  modelsLoading?: boolean;
  onModelChange?: (model: string) => void;
  askEnabled: boolean;
  onAskEnabledChange: (enabled: boolean) => void;
  questions: CommentQuestion[];
  partialAnswers: Record<string, string>;
  onSelect: (commentId: number) => void;
  onReply: (parent: Comment, text: string) => void;
  onResolve: (commentId: number) => void;
  draftQuote: string | null;
  onCreate: (text: string) => void;
  onCancelDraft: () => void;
  focusedId: number | null;
  choices: Record<number, DocxCommentChoice>;
  busy: boolean;
  onChoose: (commentId: number, optionId: string | null) => void;
  onReopen: (commentId: number) => void;
  nativeRevisions: ReactNode;
  reviewPanel?: ReactNode;
  hasProposals?: boolean;
  onAcceptAll?: () => void;
  readOnly?: boolean;
  resolvedHistory?: ReactNode;
  resolvedHistoryCount?: number;
};

function NewComment({ quote, onCreate, onCancel, readOnly }: { quote: string; onCreate: (text: string) => void; onCancel: () => void; readOnly: boolean }) {
  const [text, setText] = useState('');
  const send = () => {
    if (text.trim()) onCreate(text.trim());
  };
  return (
    <section aria-label="Nouveau commentaire" className="rounded-lg border border-primary p-2.5 text-sm">
      <blockquote className="mb-2 line-clamp-3 border-l-2 border-primary pl-2 text-xs text-muted-foreground">{quote}</blockquote>
      <textarea
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); }
          if (event.key === 'Escape') onCancel();
        }}
        rows={2}
        placeholder="Votre commentaire…"
        aria-label="Nouveau commentaire"
        disabled={readOnly}
        className="w-full resize-y rounded-md border border-border bg-background px-2 py-1 text-sm"
      />
      <div className="mt-1.5 flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} disabled={readOnly} className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50">Annuler</button>
        <button type="button" onClick={send} disabled={readOnly || !text.trim()} className="rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground disabled:opacity-50">Commenter</button>
      </div>
    </section>
  );
}

function Reply({ parent, onReply, readOnly }: { parent: Comment; onReply: (parent: Comment, text: string) => void; readOnly: boolean }) {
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
        disabled={readOnly}
        className="min-h-[32px] min-w-0 flex-1 resize-y rounded-md border border-border bg-background px-2 py-1 text-sm"
      />
      <button type="button" onClick={send} disabled={readOnly || !text.trim()} className="rounded-md bg-primary px-2 text-xs text-primary-foreground disabled:opacity-50">Envoyer</button>
    </div>
  );
}

export function DocxCommentsTab({ comments, providerLabel, model = '', modelOptions = [], modelsLoading = false, onModelChange, askEnabled, onAskEnabledChange, questions, partialAnswers, onSelect, onReply, onResolve, draftQuote, onCreate, onCancelDraft, focusedId, choices, busy, onChoose, onReopen, nativeRevisions, reviewPanel, hasProposals, onAcceptAll, readOnly = false, resolvedHistory, resolvedHistoryCount = 0 }: DocxCommentsTabProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const resolvedRef = useRef<HTMLDetailsElement>(null);
  const threads = comments.filter((comment) => comment.parentId === undefined || comment.parentId === null);
  const resolvedThreads = threads.filter((thread) => thread.done);
  const focusedResolved = resolvedThreads.some((thread) => thread.id === focusedId);
  const renderThread = (thread: Comment) => (
    <CommentThreadCard
      key={thread.id}
      thread={thread}
      replies={comments.filter((comment) => comment.parentId === thread.id)}
      pending={questions.filter((question) => question.commentId === thread.id)}
      partialAnswers={partialAnswers}
      focusedId={focusedId}
      choice={choices[thread.id]}
      busy={busy}
      readOnly={readOnly}
      resolved={thread.done}
      onSelect={onSelect}
      onReply={onReply}
      onResolve={onResolve}
      onReopen={onReopen}
      onChoose={onChoose}
    />
  );
  useEffect(() => {
    if (focusedId === null) return;
    if (focusedResolved && resolvedRef.current) resolvedRef.current.open = true;
    listRef.current?.querySelector(`[data-docx-comment="${focusedId}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [focusedId, focusedResolved]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      {providerLabel && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-3 py-2 text-xs text-muted-foreground">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={askEnabled} onChange={(event) => onAskEnabledChange(event.target.checked)} />
            Envoyer mes commentaires à {providerLabel}
          </label>
          {onModelChange && askEnabled && (
            <ComposerModelMenu
              effort=""
              effortOptions={NO_EFFORT}
              onSelectEffort={ignoreEffort}
              model={model}
              modelOptions={modelOptions}
              onSelectModel={onModelChange}
              modelsLoading={modelsLoading}
            />
          )}
        </div>
      )}
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {draftQuote !== null && <NewComment key={draftQuote} quote={draftQuote} onCreate={onCreate} onCancel={onCancelDraft} readOnly={readOnly} />}
        {onAcceptAll && <button type="button" disabled={readOnly || busy} onClick={onAcceptAll} className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50">Tout valider</button>}
        {reviewPanel}
        {comments.length === 0 && draftQuote === null && !nativeRevisions && !hasProposals && <p className="text-center text-sm text-muted-foreground">Aucun commentaire. Sélectionnez du texte dans le document puis cliquez sur la bulle pour commenter.</p>}
        {threads.filter((thread) => !thread.done).map(renderThread)}
        {nativeRevisions}
        {resolvedThreads.length + resolvedHistoryCount > 0 && (
          <details ref={resolvedRef} className="rounded-lg border border-border">
            <summary className="cursor-pointer px-3 py-2 text-sm font-medium">{resolvedHistoryCount ? 'Fils résolus et décisions' : 'Fils résolus'} ({resolvedThreads.length + resolvedHistoryCount})</summary>
            <div className="space-y-2 border-t border-border p-3">
              {resolvedThreads.map(renderThread)}
              {resolvedHistory}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

function CommentThreadCard({ thread, replies, pending, partialAnswers, focusedId, choice, busy, readOnly, resolved = false, onSelect, onReply, onResolve, onReopen, onChoose }: {
  thread: Comment;
  replies: Comment[];
  pending: CommentQuestion[];
  partialAnswers: Record<string, string>;
  focusedId: number | null;
  choice: DocxCommentChoice | undefined;
  busy: boolean;
  readOnly: boolean;
  resolved?: boolean;
  onSelect: (commentId: number) => void;
  onReply: (parent: Comment, text: string) => void;
  onResolve: (commentId: number) => void;
  onReopen: (commentId: number) => void;
  onChoose: (commentId: number, optionId: string | null) => void;
}) {
  return (
    <article data-docx-comment={thread.id} className={`rounded-lg border p-2.5 text-sm ${thread.id === focusedId ? 'border-primary' : 'border-border'}`}>
      <div className="relative [&_a]:relative [&_a]:z-10 [&_a]:inline">
        <button type="button" onClick={() => onSelect(thread.id)} className="block w-full text-left after:absolute after:inset-0" title="Voir dans le document">
          <CommentAuthor author={thread.author || 'Inconnu'} />
        </button>
        <CommentMarkdown>{displayCommentText(getCommentText(thread.content), choice)}</CommentMarkdown>
      </div>
      {choice && <CommentChoices choice={choice} busy={busy} readOnly={readOnly || resolved} onChoose={(optionId) => onChoose(thread.id, optionId)} />}
      {replies.map((reply) => (
        <div key={reply.id} className="mt-2 border-l-2 border-border pl-2">
          <CommentAuthor author={reply.author || 'Inconnu'} />
          <CommentMarkdown>{displayCommentText(getCommentText(reply.content), choice)}</CommentMarkdown>
        </div>
      ))}
      {pending.map((question) => (
        <div key={question.token} role="status" className="mt-2 border-l-2 border-primary pl-2 text-xs text-muted-foreground">
          <strong>{question.providerLabel} répond…</strong>
          {partialAnswers[question.token] && <CommentMarkdown>{displayCommentText(partialAnswers[question.token], choice)}</CommentMarkdown>}
        </div>
      ))}
      {resolved ? <>
        <p className="mt-1.5 text-xs font-medium text-muted-foreground">Résolu</p>
        <button type="button" onClick={() => onReopen(thread.id)} disabled={readOnly} className="mt-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50">Rouvrir le fil</button>
      </> : <>
        <Reply parent={thread} onReply={onReply} readOnly={readOnly} />
        <button type="button" onClick={() => onResolve(thread.id)} disabled={readOnly} className="mt-1.5 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50">Marquer comme résolu</button>
      </>}
    </article>
  );
}

function displayCommentText(text: string, choice: DocxCommentChoice | undefined) {
  return choice ? commentDisplayText(text) : text;
}

function CommentChoices({ choice, busy, readOnly = false, onChoose }: { choice: DocxCommentChoice; busy: boolean; readOnly?: boolean; onChoose: (optionId: string | null) => void }) {
  const optionLabel = (optionId: string | null) => optionId === null
    ? 'Texte d’origine'
    : choice.options.find((option) => option.id === optionId)?.text ?? 'Option retirée';
  return (
    <section aria-label="Choix de révision" className="mt-2 rounded-md bg-muted/50 p-2">
      <p className="mb-1 text-xs font-medium">Choisir une version</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-label="Choisir le texte d’origine" aria-pressed={choice.selected === null} disabled={busy || readOnly} onClick={() => onChoose(null)} className="rounded-md border border-border px-2 py-1 text-left text-xs hover:bg-background disabled:opacity-50">
          <span className="block font-medium">Texte d’origine{choice.selected === null ? ' · Choix actif' : ''}</span>
          <span>{choice.original}</span>
        </button>
        {choice.options.map((option) => (
          <button key={option.id} type="button" aria-pressed={choice.selected === option.id} disabled={busy || readOnly} onClick={() => onChoose(option.id)} className="rounded-md border border-border px-2 py-1 text-left text-xs hover:bg-background disabled:opacity-50">
            {option.text}{choice.selected === option.id ? ' · Choix actif' : ''}
          </button>
        ))}
      </div>
      {choice.history.length > 0 && (
        <ol aria-label="Historique des choix" className="mt-2 space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
          {choice.history.map((entry, index) => (
            <li key={`${entry.at}:${index}`}>
              <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time> : {optionLabel(entry.optionId)}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
