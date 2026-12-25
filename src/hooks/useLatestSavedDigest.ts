import { useEffect, type Dispatch, type SetStateAction } from 'react';
import type { FollowupServices } from '../model/contextTypes';
import type { FollowupDigest } from '../model/types';

export type DigestEntry = {
  scopeKey: string;
  digest: FollowupDigest;
};

export function useLatestSavedDigest({
  services,
  isOfflineLocal,
  effectiveSelection,
  scopeKey,
  setDigestEntry,
}: {
  services?: FollowupServices;
  isOfflineLocal: boolean;
  effectiveSelection: string;
  scopeKey: string;
  setDigestEntry: Dispatch<SetStateAction<DigestEntry | null>>;
}) {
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
      .catch(() => {
        // Best-effort hydration of the latest saved digest; generation remains available manually.
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSelection, isOfflineLocal, scopeKey, services, setDigestEntry]);
}
