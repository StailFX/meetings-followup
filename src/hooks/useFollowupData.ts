import { useCallback, useEffect, useRef, useState } from 'react';
import type { FollowupData, SetQuestionStatusCommand } from '../client/types';
import type { FollowupContext } from '../model/contextTypes';
import { demoMeetings, demoTasks, loadDemoQuestions, saveDemoQuestions } from '../model/demoData';
import { fetchLiveFollowupSnapshot, isUnauthorized } from '../model/formatters';
import type { MeetingSummary, Question, Task } from '../model/types';
import { clearError, setError, useFollowupDispatch } from '../store';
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

const STORAGE_ERROR =
  'Не удалось сохранить изменения в браузере. После обновления страницы они могут потеряться.';

export function useFollowupData(options: UseFollowupDataOptions) {
  const {
    context, standData, isStand, canEditQuestions, busyQuestionId,
    onStandQuestionStatus, onStandQuestionUpdated, onQuestionSaved,
  } = options;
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

  const reloadLive = useCallback(async (opts?: { preserveError?: boolean }) => {
    if (!services) return;
    const seq = ++loadSeq.current;
    try {
      const snapshot = await fetchLiveFollowupSnapshot(services);
      if (loadSeq.current !== seq) return;
      setTasks(snapshot.tasks);
      setQuestions(snapshot.questions);
      setMeetings(snapshot.meetings);
      if (!opts?.preserveError) dispatch(clearError());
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

  useLiveRefresh({ services, rootRef, loadSeq, liveActive, savingQuestion, pendingRefresh, setLoading, reloadLive });

  useEffect(() => {
    if (live) return;
    dispatch(saveDemoQuestions(questions) ? clearError() : setError(STORAGE_ERROR));
  }, [dispatch, questions, live]);

  const mutation = useQuestionStatusMutation({
    context, live, isStand, canEditQuestions, busyQuestionId, loadSeq, liveActive,
    savingQuestion, pendingRefresh, setQuestions, reloadLive,
    onStandQuestionStatus, onStandQuestionUpdated, onQuestionSaved,
  });

  return { rootRef, tasks, meetings, questions, loading, reloadLive, ...mutation };
}
