import { createContext, useContext, useEffect } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';

import { useOptionalProjectMainState } from '@/modules/project-workspace/context/ProjectsStateContext';
import { useProcessingSessions } from '@/shared/context/SessionProtectionContext';
import type { QueuedDraft, QueuedSendOptions } from '@/shared/types';

const DOCX_COMMENT_QUESTION_EVENT = 'piecemaker:docx-comment-question';

export const DocxChatInstanceContext = createContext<string | null>(null);

type DocxCommentQuestionDetail = {
  projectId: string;
  sessionId: string | null;
  instanceId: string | null;
  prompt: string;
  /** Model chosen in the Commentaires tab for this question; null keeps the chat's own model. */
  model: string | null;
  accepted: boolean;
};

type UseDocxCommentQuestionsOptions = {
  sessionId: string | null | undefined;
  input: string;
  setInput: Dispatch<SetStateAction<string>>;
  queuedDraft: QueuedDraft | null;
  handleSubmit: (event: FormEvent<HTMLFormElement>, queuedSubmission?: QueuedDraft) => Promise<void>;
  buildSendOptions?: (content: string) => QueuedSendOptions;
};

export function askOpenChat(projectId: string, sessionId: string | null, prompt: string, instanceId: string | null = null, model: string | null = null): boolean {
  const detail: DocxCommentQuestionDetail = { projectId, sessionId, instanceId, prompt, model, accepted: false };
  window.dispatchEvent(new CustomEvent(DOCX_COMMENT_QUESTION_EVENT, { detail }));
  return detail.accepted;
}

export function useDocxCommentQuestions({ sessionId, input, setInput, queuedDraft, handleSubmit, buildSendOptions }: UseDocxCommentQuestionsOptions) {
  const projectId = useOptionalProjectMainState()?.selectedProject?.projectId ?? null;
  const instanceId = useContext(DocxChatInstanceContext);
  const backgroundWork = useProcessingSessions().get(sessionId ?? '')?.background ?? false;

  useEffect(() => {
    if (!projectId) return undefined;
    const receive = (event: Event) => {
      const detail = (event as CustomEvent<DocxCommentQuestionDetail>).detail;
      if (detail.projectId !== projectId || detail.sessionId !== (sessionId ?? null) || detail.instanceId !== instanceId) return;
      if (detail.accepted || queuedDraft || backgroundWork) return;
      detail.accepted = true;
      const submit = { preventDefault: () => undefined } as FormEvent<HTMLFormElement>;
      // The answer runs in this same conversation: a chosen model applies to this turn only.
      const options = detail.model && buildSendOptions ? { ...buildSendOptions(detail.prompt), model: detail.model } : undefined;
      void handleSubmit(submit, { content: detail.prompt, attachments: [], ...(options ? { options } : {}) }).then(() => {
        if (input) setInput(input);
      });
    };
    window.addEventListener(DOCX_COMMENT_QUESTION_EVENT, receive);
    return () => window.removeEventListener(DOCX_COMMENT_QUESTION_EVENT, receive);
  }, [backgroundWork, buildSendOptions, handleSubmit, input, instanceId, projectId, queuedDraft, sessionId, setInput]);
}
