import {
  BROJS_VIRTUAL_MODULE_URL,
  isBrojsHost,
  loadBrojsVirtualModule,
  readFeatureFlag,
  resolveBooleanFeature,
  resolveSafeApiBaseUrl as resolveUiSafeApiBaseUrl,
  resolveSafeNavigationHref,
  type BrojsVirtualModule,
} from '@replica/ui/runtime';

export { BROJS_VIRTUAL_MODULE_URL, resolveBooleanFeature };
export type { BrojsVirtualModule };

export const TRUSTED_API_ORIGIN = 'https://replica.readmepls.ru';
export const DEFAULT_BROJS_API_BASE = 'https://replica.readmepls.ru/api';

export type BrojsLocationLike = { hostname?: string; search?: string };
export type BrojsRuntimeConfig = {
  apiBaseUrl: string;
  monetizationEnabled: boolean;
  aiParseEnabled: boolean;
  protocolHref: string;
  boardHref: string;
};

declare global {
  interface Window {
    System?: { import?: (specifier: string) => Promise<unknown> };
  }
}

const MONETIZATION_APPS = ['meetings-followup', 'meetings-intake'] as const;
const AI_PARSE_APPS = ['meetings-followup', 'meetings-protocol', 'meetings-intake', 'les', 'Les'] as const;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const safeCall = <T,>(fn: () => T): T | undefined => {
  try { return fn(); } catch { return undefined; }
};

function readBrojsFeature(
  vm: BrojsVirtualModule | undefined,
  featureMaps: Map<string, Record<string, unknown> | undefined>,
  apps: readonly string[],
  key: string,
  stopOnEmptyMap: boolean,
): unknown {
  let hasFeatureMap = false;
  for (const app of apps) {
    if (!featureMaps.has(app)) {
      const rawMap = safeCall(() => vm?.getFeatures?.(app));
      featureMaps.set(app, isRecord(rawMap) ? rawMap : undefined);
    }
    const featureMap = featureMaps.get(app);
    const value =
      safeCall(() => vm?.getFeatureValue?.(app, key))
      ?? (featureMap ? readFeatureFlag(featureMap, key) : undefined);
    if (value !== undefined && value !== null) return value;
    if (featureMap) {
      if (stopOnEmptyMap) return false;
      hasFeatureMap = true;
    }
  }
  return hasFeatureMap ? false : undefined;
}

export function resolveSafeApiBaseUrl(
  configured: unknown,
  currentLocation?: BrojsLocationLike | null,
): string {
  const loc = currentLocation ?? (typeof window !== 'undefined' ? window.location : undefined);
  return resolveUiSafeApiBaseUrl(configured, isBrojsHost(loc) ? DEFAULT_BROJS_API_BASE : '/api', {
    allowedOrigins: [TRUSTED_API_ORIGIN],
    allowLocalHttp: false,
    allowBrojsHosts: false,
  });
}

export function resolveBrojsRuntimeFromModule(
  vm: BrojsVirtualModule | undefined,
  currentLocation?: BrojsLocationLike | null,
): BrojsRuntimeConfig {
  const loc = currentLocation ?? (typeof window !== 'undefined' ? window.location : undefined);
  const search = loc?.search ?? '';
  const isBrojs = isBrojsHost(loc);
  const rawApi =
    safeCall(() => vm?.getConfigValue?.('meetings-followup.api'))
    ?? safeCall(() => vm?.getConfigValue?.('meetings-intake.api'));
  const maps = new Map<string, Record<string, unknown> | undefined>();
  return {
    apiBaseUrl: resolveSafeApiBaseUrl(rawApi, loc),
    monetizationEnabled: resolveBooleanFeature('monetization', readBrojsFeature(vm, maps, MONETIZATION_APPS, 'monetization', true), search, true),
    aiParseEnabled: resolveBooleanFeature('aiParse', readBrojsFeature(vm, maps, AI_PARSE_APPS, 'aiParse', false), search, true),
    protocolHref: resolveSafeNavigationHref(
      safeCall(() => vm?.getNavigationValue?.('meetings-protocol.main')),
      isBrojs ? '/meetings-intake' : '/',
    ),
    boardHref: resolveSafeNavigationHref(
      safeCall(() => vm?.getNavigationValue?.('meetings-board.main')),
      isBrojs ? '/meetings-intake#/board' : '/board',
    ),
  };
}

export async function loadBrojsRuntime(
  options: { importer?: (specifier: string) => Promise<unknown>; location?: BrojsLocationLike | null } = {},
): Promise<BrojsRuntimeConfig> {
  const vm = await loadBrojsVirtualModule(BROJS_VIRTUAL_MODULE_URL, 4000, { importer: options.importer });
  return resolveBrojsRuntimeFromModule(vm, options.location);
}
