import { useCallback, useEffect, useRef, useState } from 'react';
import type { FollowupDigest } from '../domain/types';

export function useDigestClipboard(visibleDigest: FollowupDigest | null) {
  const [copyStatus, setCopyStatus] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  const resetCopyState = useCallback(() => {
    window.clearTimeout(copyTimer.current);
    copyTimer.current = undefined;
    setCopyStatus('');
    setManualCopy(false);
  }, []);

  useEffect(() => () => {
    window.clearTimeout(copyTimer.current);
    copyTimer.current = undefined;
  }, []);

  const handleCopyDigest = useCallback(async () => {
    if (!visibleDigest) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(visibleDigest.shareText);
      setManualCopy(false);
      setCopyStatus('Дайджест скопирован.');
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopyStatus(''), 2500);
    } catch {
      window.clearTimeout(copyTimer.current);
      copyTimer.current = undefined;
      setManualCopy(true);
      setCopyStatus('Не удалось скопировать автоматически — выделите текст ниже.');
    }
  }, [visibleDigest]);

  return { copyStatus, manualCopy, resetCopyState, handleCopyDigest };
}
