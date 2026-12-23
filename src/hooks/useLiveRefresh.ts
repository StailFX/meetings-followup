import { useEffect, type MutableRefObject } from 'react';
import type { FollowupServices } from '../model/contextTypes';

type UseLiveRefreshOptions = {
  services?: FollowupServices;
  rootRef: MutableRefObject<HTMLElement | null>;
  loadSeq: MutableRefObject<number>;
  liveActive: MutableRefObject<boolean>;
  savingQuestion: MutableRefObject<boolean>;
  pendingRefresh: MutableRefObject<boolean>;
  setLoading: (value: boolean) => void;
  reloadLive: () => Promise<void>;
};

export function useLiveRefresh({
  services,
  rootRef,
  loadSeq,
  liveActive,
  savingQuestion,
  pendingRefresh,
  setLoading,
  reloadLive,
}: UseLiveRefreshOptions) {
  useEffect(() => {
    if (!services) return;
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
      if (savingQuestion.current) {
        pendingRefresh.current = true;
        return;
      }
      void reloadLive();
    };
    setLoading(true);
    startForeground();
    const unsubTask = services.subscribe?.('task', scheduleRefresh);
    const unsubQ = services.subscribe?.('question', scheduleRefresh);
    const unsubRun = services.subscribe?.('run', scheduleRefresh);
    // Coalesce paired foreground events only. Entity changes always supersede reads.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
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
      unsubTask?.();
      unsubQ?.();
      unsubRun?.();
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [liveActive, loadSeq, pendingRefresh, reloadLive, rootRef, savingQuestion, services, setLoading]);
}
