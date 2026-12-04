import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { DocxEditorRef } from '@eigenpal/docx-editor-react';
import { getCommentText } from '@eigenpal/docx-editor-core/utils/comments';
import type { Comment } from '@eigenpal/docx-editor-core/types/content';

import { useOptionalProjectMainState } from '@/modules/project-workspace/context/ProjectsStateContext';
import { askOpenChat } from '@/piecemaker/chat/useDocxCommentQuestions';
import {
  bindQuestionSession,
  buildQuestionPrompt,
  createQuestionToken,
  readAskMode,
  readDocumentQuestions,
  readQuestionTurn,
  removeQuestion,
  storeQuestion,
  writeAskMode,
} from '@/piecemaker/docx/commentQuestions';
import type { CommentQuestion, ThreadMessage } from '@/piecemaker/docx/commentQuestions';
import { api } from '@/shared/api';
import { MCP_PROVIDER_NAMES } from '@/shared/constants';
import { useSelectedProvider } from '@/shared/hooks/useSelectedProvider';

const ANSWER_POLL_MS = 3000;
const RECENT_MESSAGES = 200;
const UNSENT_QUESTION_MS = 10 * 60 * 1000;

type UseCommentQuestionsOptions = {
  projectId?: string;
  filePath?: string;
  documentName: string;
  editorRef: RefObject<DocxEditorRef>;
  addReply: (commentId: number, text: string, author: string) => boolean;
  onAnswered: () => void;
};

async function readMessages(sessionId: string, limit: number | null) {
  const response = await api.providers.sessionMessages(sessionId, { limit });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  const messages: unknown = (body?.data ?? body)?.messages;
  return Array.isArray(messages) ? messages : [];
}

async function readRunningSessions() {
  const response = await api.runningSessions();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  const sessions: { sessionId: string }[] = body?.data?.sessions ?? [];
  return new Set(sessions.map((session) => session.sessionId));
}

function commentedPassage(editor: DocxEditorRef | null, commentId: number) {
  const view = editor?.getEditorRef()?.getView();
  if (!view) return { passage: '', paragraphs: '' };
  let passage = '';
  const paragraphs = new Set<string>();
  view.state.doc.descendants((node, _position, parent) => {
    if (!node.isText || !node.marks.some((mark) => mark.type.name === 'comment' && mark.attrs.commentId === commentId)) return;
    passage += node.text ?? '';
    if (parent) paragraphs.add(parent.textContent);
  });
  return { passage, paragraphs: [...paragraphs].join('\n') };
}

export function useCommentQuestions({ projectId, filePath, documentName, editorRef, addReply, onAnswered }: UseCommentQuestionsOptions) {
  const mainState = useOptionalProjectMainState();
  const chosenProvider = useSelectedProvider();
  const selectedSession = mainState?.selectedSession?.__projectId === projectId ? mainState?.selectedSession : null;
  const sessionId = selectedSession?.id ?? null;
  const chatProjectId = mainState?.selectedProject?.projectId;
  const provider = selectedSession ? selectedSession.__provider : chatProjectId === projectId ? chosenProvider : null;
  const providerLabel = provider ? MCP_PROVIDER_NAMES[provider] : null;
  const [askEnabled, setAskEnabled] = useState(readAskMode);
  const [questions, setQuestions] = useState<CommentQuestion[]>([]);
  const [partialAnswers, setPartialAnswers] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const polling = useRef(false);
  const answered = useRef(onAnswered);
  answered.current = onAnswered;
  const reply = useRef(addReply);
  reply.current = addReply;

  useEffect(() => {
    setQuestions(projectId && filePath ? readDocumentQuestions(projectId, filePath) : []);
    setPartialAnswers({});
    setNotice(null);
  }, [filePath, projectId]);

  const changeAskEnabled = useCallback((enabled: boolean) => {
    writeAskMode(enabled);
    setAskEnabled(enabled);
  }, []);

  const finish = useCallback((token: string) => {
    removeQuestion(token);
    setQuestions((current) => current.filter((question) => question.token !== token));
  }, []);

  const ask = useCallback((commentId: number, text: string, thread: ThreadMessage[]) => {
    if (!askEnabled || !providerLabel || !projectId || !filePath) return;
    setNotice(null);
    const token = createQuestionToken();
    const prompt = buildQuestionPrompt({
      documentName,
      filePath,
      commentId,
      ...commentedPassage(editorRef.current, commentId),
      thread,
      question: text,
    });
    const question = { token, sessionId, providerLabel, projectId, filePath, commentId, prompt, askedAt: Date.now() };
    storeQuestion(question);
    if (!askOpenChat(projectId, sessionId, prompt)) {
      removeQuestion(token);
      setNotice(`Le commentaire est enregistré, mais ${providerLabel} ne l’a pas reçu : le chat n’est pas ouvert, un message y attend déjà ou un travail s’y déroule en arrière-plan.`);
      return;
    }
    setQuestions((current) => [...current, question]);
  }, [askEnabled, documentName, editorRef, filePath, projectId, providerLabel, sessionId]);

  const askComment = useCallback((comment: Comment) => {
    ask(comment.id, getCommentText(comment.content), []);
  }, [ask]);

  const askReply = useCallback((reply: Comment, parent: Comment) => {
    const earlier = (editorRef.current?.getComments() ?? []).filter((comment) => comment.parentId === parent.id && comment.id !== reply.id);
    const thread = [parent, ...earlier].map((comment) => ({ author: comment.author || 'Inconnu', text: getCommentText(comment.content) }));
    ask(parent.id, getCommentText(reply.content), thread);
  }, [ask, editorRef]);

  const forgetComment = useCallback((comment: Comment) => {
    setQuestions((current) => {
      current.filter((question) => question.commentId === comment.id).forEach((question) => removeQuestion(question.token));
      return current.filter((question) => question.commentId !== comment.id);
    });
  }, []);

  useEffect(() => {
    if (questions.length === 0) return undefined;
    const followQuestion = async (question: CommentQuestion, running: Set<string>) => {
      const questionSession = question.sessionId ?? sessionId;
      if (!questionSession) {
        if (Date.now() - question.askedAt > UNSENT_QUESTION_MS) {
          finish(question.token);
          setNotice(`${question.providerLabel} n’a pas reçu la question : aucune conversation n’a démarré.`);
        }
        return;
      }
      if (!question.sessionId) {
        bindQuestionSession(question.token, questionSession);
        setQuestions((current) => current.map((asked) => asked.token === question.token ? { ...asked, sessionId: questionSession } : asked));
      }
      const isRunning = running.has(questionSession);
      let turn = readQuestionTurn(await readMessages(questionSession, RECENT_MESSAGES), question.prompt, question.askedAt);
      if (turn === null && !isRunning) turn = readQuestionTurn(await readMessages(questionSession, null), question.prompt, question.askedAt);
      if (turn === null) {
        if (!isRunning && Date.now() - question.askedAt > UNSENT_QUESTION_MS) {
          finish(question.token);
          setNotice(`${question.providerLabel} n’a pas reçu la question : elle n’apparaît pas dans le chat.`);
        }
        return;
      }
      if (isRunning) {
        setPartialAnswers((current) => current[question.token] === turn ? current : { ...current, [question.token]: turn ?? '' });
        return;
      }
      if (!turn) {
        finish(question.token);
        setNotice(`${question.providerLabel} n’a écrit aucune réponse à copier dans le commentaire.`);
        return;
      }
      const editor = editorRef.current;
      const comments = editor?.getComments() ?? [];
      if (!editor || comments.length === 0) return;
      if (!comments.some((comment) => comment.id === question.commentId)) {
        finish(question.token);
        return;
      }
      if (!removeQuestion(question.token)) {
        finish(question.token);
        return;
      }
      if (reply.current(question.commentId, turn, question.providerLabel)) answered.current();
      else setNotice(`${question.providerLabel} a répondu dans le chat, mais la réponse n’a pas pu être copiée dans le commentaire.`);
      finish(question.token);
    };
    const poll = async () => {
      if (polling.current) return;
      polling.current = true;
      try {
        const running = await readRunningSessions();
        await Promise.all(questions.map((question) => followQuestion(question, running).catch(() => undefined)));
      } catch {
        return;
      } finally {
        polling.current = false;
      }
    };
    void poll();
    const timer = window.setInterval(() => { void poll(); }, ANSWER_POLL_MS);
    return () => window.clearInterval(timer);
  }, [editorRef, finish, questions, sessionId]);

  return { providerLabel, askEnabled, changeAskEnabled, askComment, askReply, forgetComment, questions, partialAnswers, notice };
}
