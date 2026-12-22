import { parseFollowupDigest } from '../data/digestParser';
import { requestFollowupDigest } from '../data/standClient';
import type { RequestFollowupDigestParams } from '../data/types';
import type { FollowupDigest } from '../domain/types';
import type { FollowupContext } from './types';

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
  if (services.generateDigest) {
    return (params) => services.generateDigest!(params).then(parseFollowupDigest);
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
