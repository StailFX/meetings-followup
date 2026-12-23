import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'react-redux';
import { createStandClient } from '../client/followupClient';
import type {
  FollowupData,
  RequestFollowupDigestParams,
  SetQuestionStatusCommand,
} from '../client/types';
import type { FollowupContext } from '../model/contextTypes';
import { createLinkedAbortController } from '../client/digestRunner';
import type { Question } from '../model/types';
import {
  selectMeetingScope,
  selectMeetingSelectionValue,
  useFollowupDispatch,
  type RootState,
} from '../store';

export type StandScreenState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; unauthorized: boolean }
  | { kind: 'ready'; data: FollowupData; refreshing: boolean };

export function useStandData(context?: FollowupContext) {
  const dispatch = useFollowupDispatch();
  const { getState } = useStore<RootState>();
  const hostSession = Boolean(context?.auth) || Boolean(context?.onUnauthorized);
  const client = useMemo(
    () =>
      createStandClient({
        includeRuns: true,
        apiBaseUrl: context?.apiBaseUrl,
        hostSession,
        onUnauthorized: context?.onUnauthorized,
      }),
    [context?.apiBaseUrl, context?.onUnauthorized, hostSession],
  );
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<StandScreenState>({ kind: 'loading' });

  useEffect(() => {
    const { controller, cleanup } = createLinkedAbortController(context?.signal);
    setState((current) =>
      current.kind === 'ready' ? { ...current, refreshing: true } : { kind: 'loading' },
    );
    client
      .load(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        const selection = selectMeetingSelectionValue(getState());
        if (selection !== 'all' && !data.meetings.some(({ id }) => id === selection)) {
          dispatch(selectMeetingScope('all'));
        }
        setState({ kind: 'ready', data, refreshing: false });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : 'Не удалось загрузить сводку.';
        setState({ kind: 'error', message, unauthorized: /сессия истекла|войдите/i.test(message) });
      });
    return () => {
      cleanup();
      controller.abort();
    };
  }, [client, context?.signal, dispatch, getState, revision]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const onQuestionUpdated = useCallback((updated: Question) => {
    setState((current) =>
      current.kind === 'ready'
        ? {
            kind: 'ready',
            refreshing: current.refreshing,
            data: {
              ...current.data,
              questions: current.data.questions.map((item) => (item.id === updated.id ? updated : item)),
            },
          }
        : current,
    );
  }, []);
  const onQuestionStatus = useCallback(
    (command: SetQuestionStatusCommand) => client.setQuestionStatus(command),
    [client],
  );
  const onDigest = useCallback(
    (params: RequestFollowupDigestParams) => client.generateDigest(params),
    [client],
  );

  return { state, refresh, onQuestionUpdated, onQuestionStatus, onDigest };
}
