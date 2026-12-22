import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'react-redux';
import { createStandClient } from '../data/standClient';
import type {
  FollowupData,
  RequestFollowupDigestParams,
  SetQuestionStatusCommand,
} from '../data/types';
import type { Question } from '../domain/types';
import {
  selectMeetingScope,
  selectMeetingSelectionValue,
  useFollowupDispatch,
  type RootState,
} from '../store';
import { FollowupView } from './FollowupView';
import { StandShell } from './StandShell';
import type { FollowupContext } from './types';

type StandScreenState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; unauthorized: boolean }
  | { kind: 'ready'; data: FollowupData; refreshing: boolean };

export function StandScreen({
  context,
  aiParseEnabled = true,
  explicitUsedRunsCount,
}: {
  context?: FollowupContext;
  aiParseEnabled?: boolean;
  explicitUsedRunsCount?: number;
}) {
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
    const controller = new AbortController();
    const hostSignal = context?.signal;
    const onHostAbort = () => controller.abort();
    if (hostSignal) {
      if (hostSignal.aborted) controller.abort();
      else hostSignal.addEventListener('abort', onHostAbort, { once: true });
    }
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
      hostSignal?.removeEventListener('abort', onHostAbort);
      controller.abort();
    };
  }, [client, context?.signal, dispatch, getState, revision]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const onStandQuestionUpdated = useCallback((updated: Question) => {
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
  const onStandQuestionStatus = useCallback(
    (command: SetQuestionStatusCommand) => client.setQuestionStatus(command),
    [client],
  );
  const onStandDigest = useCallback(
    (params: RequestFollowupDigestParams) => client.generateDigest(params),
    [client],
  );

  if (state.kind === 'ready') {
    return (
      <FollowupView
        context={context}
        standData={state.data}
        standRefreshing={state.refreshing}
        isStand
        aiParseEnabled={aiParseEnabled}
        explicitUsedRunsCount={explicitUsedRunsCount}
        onRefresh={refresh}
        onStandQuestionStatus={onStandQuestionStatus}
        onStandQuestionUpdated={onStandQuestionUpdated}
        onStandDigest={onStandDigest}
      />
    );
  }

  return <StandShell context={context} state={state} onRetry={refresh} />;
}
