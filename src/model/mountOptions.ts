import { resolveBooleanFeature, resolveSafeApiBaseUrl } from '../brojsRuntime';
import type { FollowupContext } from './contextTypes';

export function isHtmlElement(value: unknown): value is HTMLElement {
  return (
    typeof value === 'object'
    && value !== null
    && (value as { nodeType?: unknown }).nodeType === 1
  );
}

export function resolveEmbeddedMountOptions(context?: FollowupContext) {
  const loc = typeof window !== 'undefined' ? window.location : undefined;
  const apiBaseUrl =
    context?.apiBaseUrl !== undefined ? resolveSafeApiBaseUrl(context.apiBaseUrl, loc) : undefined;
  const monetizationEnabled = resolveBooleanFeature(
    'monetization',
    context?.flags?.monetization,
    loc?.search ?? '',
    true,
  );
  const aiParseEnabled = resolveBooleanFeature(
    'aiParse',
    context?.flags?.aiParse,
    loc?.search ?? '',
    true,
  );
  const resolvedContext: FollowupContext | undefined = context
    ? {
        ...context,
        ...(apiBaseUrl !== undefined ? { apiBaseUrl } : {}),
        flags: {
          ...context.flags,
          monetization: monetizationEnabled,
          aiParse: aiParseEnabled,
        },
      }
    : undefined;
  const effectiveMode = resolvedContext?.services ? undefined : (resolvedContext?.mode ?? 'stand');

  return { resolvedContext, effectiveMode, monetizationEnabled, aiParseEnabled };
}
