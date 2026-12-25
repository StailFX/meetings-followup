import { requestFollowupDigest } from './digestClient';
import { parseFollowupDigest } from './digestParser';
import type { RequestFollowupDigestParams } from './types';
import type { FollowupContext } from '../model/contextTypes';
import type { FollowupDigest } from '../model/types';

export type DigestRunner = (params: RequestFollowupDigestParams) => Promise<FollowupDigest>;

type ResolveDigestRunnerOptions = {
  isOfflineLocal: boolean;
  effectiveSelection: string;
  sandbox: boolean;
  hostSession: boolean;
  context?: FollowupContext;
  onStandDigest?: DigestRunner;
  embeddedClient?: { generateDigest: DigestRunner } | null;
};

export function resolveDigestRunner({
  isOfflineLocal,
  effectiveSelection,
  sandbox,
  hostSession,
  context,
  onStandDigest,
  embeddedClient,
}: ResolveDigestRunnerOptions): DigestRunner | null {
  if (isOfflineLocal || effectiveSelection === '') return null;
  if (onStandDigest) return onStandDigest;
  const services = context?.services;
  if (!services || sandbox) return null;
  const generateDigest = services.generateDigest;
  if (generateDigest) {
    return (params) => generateDigest(params).then(parseFollowupDigest);
  }
  if (hostSession) {
    return (params) =>
      requestFollowupDigest({
        apiBaseUrl: context?.apiBaseUrl,
        hostSession: true,
        onUnauthorized: context?.onUnauthorized,
        ...params,
      });
  }
  return embeddedClient ? (params) => embeddedClient.generateDigest(params) : null;
}

export function createLinkedAbortController(hostSignal?: AbortSignal): {
  controller: AbortController;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const onHostAbort = () => controller.abort();
  if (hostSignal) {
    if (hostSignal.aborted) controller.abort();
    else hostSignal.addEventListener('abort', onHostAbort, { once: true });
  }
  return {
    controller,
    cleanup: () => hostSignal?.removeEventListener('abort', onHostAbort),
  };
}
