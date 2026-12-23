import type { FollowupDigest } from '../model/types';
import { parseFollowupDigest } from './digestParser';
import { createSessionTransport, type SessionTransport } from './sessionClient';
import type { RequestFollowupDigestOptions, RequestFollowupDigestParams } from './types';

export async function postFollowupDigest(
  transport: SessionTransport,
  params: RequestFollowupDigestParams,
): Promise<FollowupDigest> {
  await transport.ensureSession();
  if (params.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  const payload = await transport.request('/followup/digest', {
    signal: params.signal,
    body: { meetingId: params.meetingId, asOfDate: params.asOfDate, mode: params.mode },
  });
  const digest = parseFollowupDigest(payload);
  transport.resetUnauthorized();
  return digest;
}

/** Запрашивает дайджест у POST /api/followup/digest с общей логикой сессии и 401. */
export function requestFollowupDigest(
  options: RequestFollowupDigestOptions,
): Promise<FollowupDigest> {
  const transport = createSessionTransport({
    fetcher: options.fetcher,
    apiBaseUrl: options.apiBaseUrl,
    hostSession: options.hostSession,
    onUnauthorized: options.onUnauthorized,
  });
  return postFollowupDigest(transport, {
    meetingId: options.meetingId,
    asOfDate: options.asOfDate,
    mode: options.mode,
    signal: options.signal,
  });
}
