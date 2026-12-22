import { useCallback, useEffect, useRef, useState } from 'react';
import type { FollowupData, SetQuestionStatusCommand } from '../data/types';
import type { MeetingSummary, Question, Task } from '../domain/types';
import { clearError, setError, useFollowupDispatch } from '../store';
import { demoMeetings, demoTasks, loadDemoQuestions, questionStorageKey } from './demoData';
import { buildMeetingSummaries, isUnauthorized } from './formatters';
import type { FollowupContext } from './types';
import { useLiveRefresh } from './useLiveRefresh';
import { useQuestionStatusMutation } from './useQuestionStatusMutation';

type UseFollowupDataOptions = {
  context?: FollowupContext;
  standData?: FollowupData;
  isStand: boolean;
  canEditQuestions: boolean;
  busyQuestionId: string | null;
  onStandQuestionStatus?: (command: SetQuestionStatusCommand) => Promise<Question>;
  onStandQuestionUpdated?: (question: Question) => void;
  onQuestionSaved?: () => void;
};

export function useFollowupData({
  context,
  standData,
  isStand,
  canEditQuestions,
  busyQuestionId,
  onStandQuestionStatus,
  onStandQuestionUpdated,
  onQuestionSaved,
}: UseFollowupDataOptions) {
  const dispatch = useFollowupDispatch();
  const services = context?.services;
  const onUnauthorized = context?.onUnauthorized;
  const live = Boolean(services) || isStand;
  const rootRef = useRef<HTMLElement | null>(null);

  const [tasks, setTasks] = useState<readonly Task[]>(() =>
    services ? [] : standData ? standData.tasks : demoTasks,
  );
  const [meetings, setMeetings] = useState<readonly MeetingSummary[]>(() =>
    services ? [] : standData ? standData.meetings : demoMeetings,
  );
  const [questions, setQuestions] = useState<Question[]>(() =>
    services ? [] : standData ? [...standData.questions] : loadDemoQuestions(),
  );
  const [loading, setLoading] = useState(Boolean(services));

  const loadSeq = useRef(0);
  const liveActive = useRef(false);
  const savingQuestion = useRef(false);
  const pendingRefresh = useRef(false);

  useEffect(() => {
    if (!isStand || !standData) return;
    setTasks(standData.tasks);
    setMeetings(standData.meetings);
    setQuestions([...standData.questions]);
  }, [isStand, standData]);

  const reloadLive = useCallback(async (options?: { preserveError?: boolean }) => {
    if (!services) return;
    const seq = ++loadSeq.current;
    try {
      const [loadedTasks, loadedQuestions, loadedMeetings] = await Promise.all([
        services.listTasks(),
        services.listQuestions(),
        services.listMeetings
          ? services.listMeetings().catch((error: unknown) => {
              if (isUnauthorized(error)) throw error;
              return [];
            })
          : Promise.resolve([]),
      ]);
      if (loadSeq.current !== seq) return;
      setTasks(loadedTasks);
      setQuestions([...loadedQuestions]);
      setMeetings(buildMeetingSummaries(loadedMeetings, loadedTasks, loadedQuestions));
      if (!options?.preserveError) dispatch(clearError());
    } catch (error) {
      if (loadSeq.current !== seq) return;
      if (isUnauthorized(error)) {
        onUnauthorized?.();
        dispatch(setError('Сессия истекла. Войдите снова.'));
        return;
      }
      dispatch(setError(error instanceof Error ? error.message : 'Не удалось загрузить данные сводки.'));
    } finally {
      if (loadSeq.current === seq) setLoading(false);
    }
  }, [dispatch, services, onUnauthorized]);

  useLiveRefresh({
    services, rootRef, loadSeq, liveActive, savingQuestion, pendingRefresh, setLoading, reloadLive,
  });

  useEffect(() => {
    if (live) return;
    try {
      const statuses = Object.fromEntries(questions.map((q) => [q.id, q.status]));
      localStorage.setItem(questionStorageKey, JSON.stringify(statuses));
      dispatch(clearError());
    } catch {
      dispatch(
        setError('Не удалось сохранить изменения в браузере. После обновления страницы они могут потеряться.'),
      );
    }
  }, [dispatch, questions, live]);

  const mutation = useQuestionStatusMutation({
    context, live, isStand, canEditQuestions, busyQuestionId,
    loadSeq, liveActive, savingQuestion, pendingRefresh,
    setQuestions, reloadLive, onStandQuestionStatus, onStandQuestionUpdated, onQuestionSaved,
  });

  return { rootRef, tasks, meetings, questions, loading, reloadLive, ...mutation };
}
