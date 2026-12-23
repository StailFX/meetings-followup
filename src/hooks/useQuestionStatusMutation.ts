import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { SetQuestionStatusCommand } from '../client/types';
import type { FollowupContext } from '../model/contextTypes';
import { isUnauthorized } from '../model/formatters';
import { canToggleQuestion } from '../model/permissions';
import { applyLocalQuestionStatus, buildQuestionStatusCommand } from '../model/questionUpdates';
import type { Question, QuestionStatus } from '../model/types';
import { clearError, setBusyQuestionId, setError, useFollowupDispatch } from '../store';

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

export function useQuestionStatusMutation(options: UseQuestionMutationOptions) {
  const {
    context, live, isStand, canEditQuestions, busyQuestionId,
    loadSeq, liveActive, savingQuestion, pendingRefresh, setQuestions,
    reloadLive, onStandQuestionStatus, onStandQuestionUpdated, onQuestionSaved,
  } = options;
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
        setQuestions((current) => applyLocalQuestionStatus(current, question.id, status, trimmedAnswer));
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
        const updated = await writer(buildQuestionStatusCommand(question, status, trimmedAnswer));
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
