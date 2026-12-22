import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createStandClient } from '../data/standClient';
import type { RequestFollowupDigestParams } from '../data/types';
import type { FollowupSummary } from '../domain/classify';
import { buildLocalDigest } from '../domain/localDigest';
import type { FollowupDigest, FollowupHorizon } from '../domain/types';
import { createLinkedAbortController, resolveDigestRunner } from './digestRunner';
import type { FollowupContext } from './types';
import { useDigestClipboard } from './useDigestClipboard';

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

export function useFollowupDigest({
  context,
  live,
  sandbox,
  aiParseEnabled,
  effectiveSelection,
  scopeTitle,
  asOfDate,
  horizon,
  followupSummary,
  onStandDigest,
}: UseFollowupDigestOptions) {
  const services = context?.services;
  const isOfflineLocal = !live || sandbox;
  const hostSession = Boolean(context?.auth) || Boolean(context?.onUnauthorized);

  const embeddedClient = useMemo(
    () =>
      services && !sandbox && !hostSession && !services.generateDigest
        ? createStandClient({
            apiBaseUrl: context?.apiBaseUrl,
            hostSession,
            onUnauthorized: context?.onUnauthorized,
          })
        : null,
    [services, sandbox, context?.apiBaseUrl, hostSession, context?.onUnauthorized],
  );

  const scopeKey = `${effectiveSelection}|${asOfDate}|${live ? 'live' : 'local'}|${sandbox ? '1' : '0'}`;
  const [digestEntry, setDigestEntry] = useState<{ scopeKey: string; digest: FollowupDigest } | null>(null);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState('');

  const digestSeq = useRef(0);
  const digestAbortRef = useRef<AbortController | null>(null);
  const prevScopeKey = useRef(scopeKey);
  const visibleDigest = digestEntry?.scopeKey === scopeKey ? digestEntry.digest : null;
  const { copyStatus, manualCopy, resetCopyState, handleCopyDigest } = useDigestClipboard(visibleDigest);

  const abortInFlightDigest = useCallback(() => {
    digestAbortRef.current?.abort();
    digestAbortRef.current = null;
  }, []);

  useEffect(() => {
    if (prevScopeKey.current === scopeKey) return;
    prevScopeKey.current = scopeKey;
    digestSeq.current += 1;
    abortInFlightDigest();
    resetCopyState();
    setDigestEntry(null);
    setDigestLoading(false);
    setDigestError('');
  }, [abortInFlightDigest, resetCopyState, scopeKey]);

  useEffect(() => () => {
    digestSeq.current += 1;
    abortInFlightDigest();
  }, [abortInFlightDigest]);

  useEffect(() => {
    if (!services?.getLatestDigest || isOfflineLocal || effectiveSelection === '') return;
    let cancelled = false;
    const reqScopeKey = scopeKey;
    const reqMeetingId = effectiveSelection === 'all' ? null : effectiveSelection;
    void services
      .getLatestDigest(reqMeetingId)
      .then((saved) => {
        if (!cancelled && saved) {
          setDigestEntry((prev) =>
            prev?.scopeKey === reqScopeKey ? prev : { scopeKey: reqScopeKey, digest: saved },
          );
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [effectiveSelection, isOfflineLocal, scopeKey, services]);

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
      setDigestEntry({
        scopeKey: requestScopeKey,
        digest: buildLocalDigest(followupSummary, scopeTitle, asOfDate, horizon),
      });
      return;
    }

    const { controller, cleanup } = createLinkedAbortController(context?.signal);
    digestAbortRef.current = controller;
    setDigestLoading(true);
    try {
      const result = await digestRunner({
        meetingId: effectiveSelection === 'all' ? null : effectiveSelection,
        asOfDate,
        mode: aiParseEnabled ? 'live' : 'manual',
        signal: controller.signal,
      });
      if (digestSeq.current !== seq || controller.signal.aborted) return;
      setDigestEntry({ scopeKey: requestScopeKey, digest: result });
    } catch (error) {
      if (digestSeq.current !== seq || controller.signal.aborted) return;
      setDigestError(error instanceof Error ? error.message : 'Не удалось собрать дайджест.');
    } finally {
      cleanup();
      if (digestAbortRef.current === controller) digestAbortRef.current = null;
      if (digestSeq.current === seq) setDigestLoading(false);
    }
  }, [
    abortInFlightDigest, aiParseEnabled, asOfDate, context, effectiveSelection, embeddedClient,
    followupSummary, horizon, hostSession, isOfflineLocal, onStandDigest, resetCopyState,
    sandbox, scopeKey, scopeTitle,
  ]);

  return {
    isOfflineLocal, visibleDigest, digestLoading, digestError,
    copyStatus, manualCopy, handleGenerateDigest, handleCopyDigest,
  };
}
