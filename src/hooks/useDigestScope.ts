import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createStandClient } from '../client/followupClient';
import type { FollowupContext } from '../model/contextTypes';
import { useDigestClipboard } from './useDigestClipboard';
import { useLatestSavedDigest, type DigestEntry } from './useLatestSavedDigest';

export function useDigestScope({
  context,
  sandbox,
  hostSession,
  isOfflineLocal,
  effectiveSelection,
  scopeKey,
}: {
  context?: FollowupContext;
  sandbox: boolean;
  hostSession: boolean;
  isOfflineLocal: boolean;
  effectiveSelection: string;
  scopeKey: string;
}) {
  const services = context?.services;
  const [digestEntry, setDigestEntry] = useState<DigestEntry | null>(null);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState('');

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

  useLatestSavedDigest({ services, isOfflineLocal, effectiveSelection, scopeKey, setDigestEntry });

  return {
    embeddedClient,
    visibleDigest,
    setDigestEntry,
    digestLoading,
    setDigestLoading,
    digestError,
    setDigestError,
    digestSeq,
    digestAbortRef,
    abortInFlightDigest,
    copyStatus,
    manualCopy,
    resetCopyState,
    handleCopyDigest,
  };
}
