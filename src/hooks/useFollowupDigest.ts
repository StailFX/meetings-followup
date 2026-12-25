import { useCallback } from 'react';
import type { RequestFollowupDigestParams } from '../client/types';
import type { FollowupSummary } from '../model/classify';
import type { FollowupContext } from '../model/contextTypes';
import { createLinkedAbortController, resolveDigestRunner } from '../client/digestRunner';
import { isUnauthorized } from '../model/formatters';
import { buildLocalDigest } from '../model/localDigest';
import type { FollowupDigest, FollowupHorizon } from '../model/types';
import { useDigestScope } from './useDigestScope';

type UseFollowupDigestOptions = {
  context?: FollowupContext;
  live: boolean;
  sandbox: boolean;
  aiParseEnabled: boolean;
  effectiveSelection: string;
  scopeTitle: string;
  asOfDate: string;
  horizon: FollowupHorizon;
  followupSummary: FollowupSummary;
  onStandDigest?: (params: RequestFollowupDigestParams) => Promise<FollowupDigest>;
};

export function useFollowupDigest(options: UseFollowupDigestOptions) {
  const {
    context, live, sandbox, aiParseEnabled, effectiveSelection,
    scopeTitle, asOfDate, horizon, followupSummary, onStandDigest,
  } = options;
  const isOfflineLocal = !live || sandbox;
  const hostSession = Boolean(context?.auth) || Boolean(context?.onUnauthorized);
  const scopeKey = `${effectiveSelection}|${asOfDate}|${live ? 'live' : 'local'}|${sandbox ? '1' : '0'}`;

  const state = useDigestScope({
    context, sandbox, hostSession, isOfflineLocal, effectiveSelection, scopeKey,
  });
  const {
    embeddedClient, abortInFlightDigest, digestAbortRef, digestSeq, resetCopyState,
    setDigestEntry, setDigestError, setDigestLoading,
  } = state;

  const handleGenerateDigest = useCallback(async () => {
    abortInFlightDigest();
    const seq = ++digestSeq.current;
    const requestScopeKey = scopeKey;
    setDigestError('');
    resetCopyState();

    const digestRunner = resolveDigestRunner({
      isOfflineLocal, effectiveSelection, sandbox, hostSession, context, onStandDigest, embeddedClient,
    });
    if (!digestRunner) {
      setDigestEntry({ scopeKey: requestScopeKey, digest: buildLocalDigest(followupSummary, scopeTitle, asOfDate, horizon) });
      return;
    }

    const canUseAi = aiParseEnabled && context?.auth?.role !== 'viewer';
    const { controller, cleanup } = createLinkedAbortController(context?.signal);
    digestAbortRef.current = controller;
    setDigestLoading(true);
    try {
      const result = await digestRunner({
        meetingId: effectiveSelection === 'all' ? null : effectiveSelection,
        asOfDate,
        mode: canUseAi ? 'live' : 'manual',
        signal: controller.signal,
      });
      if (digestSeq.current !== seq || controller.signal.aborted) return;
      setDigestEntry({ scopeKey: requestScopeKey, digest: result });
    } catch (error) {
      if (digestSeq.current !== seq || controller.signal.aborted) return;
      if (isUnauthorized(error)) {
        context?.onUnauthorized?.();
        setDigestError('Сессия истекла. Войдите снова.');
        return;
      }
      setDigestError(error instanceof Error ? error.message : 'Не удалось собрать дайджест.');
    } finally {
      cleanup();
      if (digestAbortRef.current === controller) digestAbortRef.current = null;
      if (digestSeq.current === seq) setDigestLoading(false);
    }
  }, [
    abortInFlightDigest, aiParseEnabled, asOfDate, context, digestAbortRef, digestSeq,
    effectiveSelection, embeddedClient, followupSummary, horizon, hostSession, isOfflineLocal,
    onStandDigest, resetCopyState, sandbox, scopeKey, scopeTitle,
    setDigestEntry, setDigestError, setDigestLoading,
  ]);

  return {
    isOfflineLocal,
    visibleDigest: state.visibleDigest,
    digestLoading: state.digestLoading,
    digestError: state.digestError,
    copyStatus: state.copyStatus,
    manualCopy: state.manualCopy,
    handleGenerateDigest,
    handleCopyDigest: state.handleCopyDigest,
  };
}
