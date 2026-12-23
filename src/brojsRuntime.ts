import {
  BROJS_VIRTUAL_MODULE_URL as UI_BROJS_VIRTUAL_MODULE_URL,
  isBrojsHost,
  loadBrojsVirtualModule,
  resolveBooleanFeature as uiResolveBooleanFeature,
  resolveSafeApiBaseUrl as resolveUiSafeApiBaseUrl,
  resolveSafeNavigationHref,
  type BrojsVirtualModule,
} from '@replica/ui/runtime';
import { AI_PARSE_APPS, MONETIZATION_APPS, readBrojsFeature, safeCall } from './client/brojsFeatures';

export const BROJS_VIRTUAL_MODULE_URL = UI_BROJS_VIRTUAL_MODULE_URL;
export const resolveBooleanFeature = uiResolveBooleanFeature;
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
