import { useEffect, useRef, type MutableRefObject } from 'react';
import type { FollowupServices } from '../model/contextTypes';

type UseLiveRefreshOptions = {
  services?: FollowupServices;
  teamId?: string;
  signal?: AbortSignal;
  rootRef: MutableRefObject<HTMLElement | null>;
  loadSeq: MutableRefObject<number>;
  loadAbortRef: MutableRefObject<AbortController | null>;
  liveActive: MutableRefObject<boolean>;
  savingQuestion: MutableRefObject<boolean>;
  pendingRefresh: MutableRefObject<boolean>;
  setLoading: (value: boolean) => void;
  reloadLive: () => Promise<void>;
  resetData: () => void;
};

export function useLiveRefresh({
  services, teamId, signal, rootRef, loadSeq, loadAbortRef,
  liveActive, savingQuestion, pendingRefresh, setLoading, reloadLive, resetData,
}: UseLiveRefreshOptions) {
  const prevTeamRef = useRef(teamId);
  const resetRef = useRef(resetData);
  resetRef.current = resetData;

  useEffect(() => {
    if (!services) return;
    if (prevTeamRef.current !== teamId) {
      prevTeamRef.current = teamId;
      resetRef.current();
    }
    liveActive.current = true;
    let foregroundRead: { seq: number; promise: Promise<void> } | undefined;
    const startForeground = () => {
      const promise = reloadLive();
      const current = { seq: loadSeq.current, promise };
      foregroundRead = current;
      void promise.finally(() => {
        if (foregroundRead === current) foregroundRead = undefined;
      });
    };
    const scheduleRefresh = () => {
      if (signal?.aborted) return;
      if (savingQuestion.current) {
        pendingRefresh.current = true;
        return;
      }
      void reloadLive();
    };
    const onHostAbort = () => {
      liveActive.current = false;
      pendingRefresh.current = false;
      loadSeq.current++;
      loadAbortRef.current?.abort();
    };
    if (signal?.aborted) {
      onHostAbort();
      return;
    }
    signal?.addEventListener('abort', onHostAbort, { once: true });
    setLoading(true);
    startForeground();
    const unsubTask = services.subscribe?.('task', scheduleRefresh);
    const unsubQ = services.subscribe?.('question', scheduleRefresh);
    const unsubRun = services.subscribe?.('run', scheduleRefresh);
    const onVisible = () => {
      if (signal?.aborted || document.visibilityState !== 'visible') return;
      if (rootRef.current?.isConnected === false) return;
      if (savingQuestion.current) {
        pendingRefresh.current = true;
        return;
      }
      if (foregroundRead && foregroundRead.seq === loadSeq.current) return;
      startForeground();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      liveActive.current = false;
      pendingRefresh.current = false;
      loadSeq.current++;
      loadAbortRef.current?.abort();
      signal?.removeEventListener('abort', onHostAbort);
      unsubTask?.();
      unsubQ?.();
      unsubRun?.();
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [liveActive, loadAbortRef, loadSeq, pendingRefresh, reloadLive, rootRef, savingQuestion, services, setLoading, signal, teamId]);
}
