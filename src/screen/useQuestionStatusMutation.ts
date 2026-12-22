import { createRequestId } from '@replica/ui/runtime';
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { SetQuestionStatusCommand } from '../data/types';
import type { Question, QuestionStatus } from '../domain/types';
import { clearError, setBusyQuestionId, setError, useFollowupDispatch } from '../store';
import { isUnauthorized } from './formatters';
import { canToggleQuestion } from './permissions';
import type { FollowupContext } from './types';

type UseQuestionMutationOptions = {
  context?: FollowupContext;
  live: boolean;
  isStand: boolean;
  canEditQuestions: boolean;
  busyQuestionId: string | null;
  loadSeq: MutableRefObject<number>;
  liveActive: MutableRefObject<boolean>;
  savingQuestion: MutableRefObject<boolean>;
  pendingRefresh: MutableRefObject<boolean>;
  setQuestions: Dispatch<SetStateAction<Question[]>>;
  reloadLive: (options?: { preserveError?: boolean }) => Promise<void>;
  onStandQuestionStatus?: (command: SetQuestionStatusCommand) => Promise<Question>;
  onStandQuestionUpdated?: (question: Question) => void;
  onQuestionSaved?: () => void;
};

export function useQuestionStatusMutation({
  context,
  live,
  isStand,
  canEditQuestions,
  busyQuestionId,
  loadSeq,
  liveActive,
  savingQuestion,
  pendingRefresh,
  setQuestions,
  reloadLive,
  onStandQuestionStatus,
  onStandQuestionUpdated,
  onQuestionSaved,
}: UseQuestionMutationOptions) {
  const dispatch = useFollowupDispatch();
  const services = context?.services;
  const onUnauthorized = context?.onUnauthorized;

  const canToggle = useCallback(
    (question: Question) =>
      canToggleQuestion(question, canEditQuestions, isStand, Boolean(onStandQuestionStatus)),
    [canEditQuestions, isStand, onStandQuestionStatus],
  );

  const changeQuestionStatus = useCallback(
    async (question: Question, status: QuestionStatus, answer?: string) => {
      if (!canToggle(question)) return;
      const trimmedAnswer = answer?.trim();
      if (!live) {
        setQuestions((current) =>
          current.map((item) =>
            item.id === question.id
              ? {
                  ...item,
                  status,
                  ...(status === 'closed' && trimmedAnswer
                    ? { answer: trimmedAnswer }
                    : status === 'open'
                      ? { answer: undefined }
                      : {}),
                }
              : item,
          ),
        );
        onQuestionSaved?.();
        return;
      }

      const writer = services ? services.setQuestionStatus : onStandQuestionStatus;
      if (!writer || busyQuestionId || savingQuestion.current) return;
      savingQuestion.current = true;
      pendingRefresh.current = false;
      dispatch(setBusyQuestionId(question.id));
      dispatch(clearError());
      try {
        const updated = await writer({
          questionId: question.id,
          expectedRevision: question.revision ?? 1,
          requestId: createRequestId(),
          status,
          ...(status === 'closed' && trimmedAnswer ? { answer: trimmedAnswer } : {}),
        });
        if (services && !liveActive.current) return;
        if (services) loadSeq.current++;
        setQuestions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        onQuestionSaved?.();
        onStandQuestionUpdated?.(updated);
      } catch (error) {
        if (services && !liveActive.current) return;
        if (services && isUnauthorized(error)) {
          onUnauthorized?.();
          dispatch(setError('Сессия истекла. Войдите снова.'));
          return;
        }
        dispatch(setError(error instanceof Error ? error.message : 'Не удалось обновить статус вопроса.'));
        if (services) {
          pendingRefresh.current = false;
          await reloadLive({ preserveError: true });
        }
      } finally {
        savingQuestion.current = false;
        dispatch(setBusyQuestionId(null));
        if (services && liveActive.current && pendingRefresh.current) {
          pendingRefresh.current = false;
          void reloadLive();
        }
      }
    },
    [
      busyQuestionId, canToggle, dispatch, live, liveActive, loadSeq,
      onQuestionSaved, onStandQuestionStatus, onStandQuestionUpdated,
      onUnauthorized, pendingRefresh, reloadLive, savingQuestion, services, setQuestions,
    ],
  );

  return { canToggleQuestion: canToggle, changeQuestionStatus };
}
