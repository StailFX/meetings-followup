export const BROJS_VIRTUAL_MODULE_URL = 'https://brojs.ru/virtual-module.js';
export const TRUSTED_API_ORIGIN = 'https://replica.readmepls.ru';
export const DEFAULT_BROJS_API_BASE = 'https://replica.readmepls.ru/api';

const BROJS_HOSTS = new Set(['ift-1.brojs.ru', 'static.brojs.ru']);

export type BrojsVirtualModule = {
  getConfigValue?: (key: string) => unknown;
  getFeatureValue?: (appName: string, key: string, fallback?: unknown) => unknown;
  getFeatures?: (appName: string) => Record<string, unknown> | undefined;
  getNavigationValue?: (key: string) => unknown;
};

export type BrojsLocationLike = {
  hostname?: string;
  search?: string;
};

export type BrojsRuntimeConfig = {
  apiBaseUrl: string;
  monetizationEnabled: boolean;
  aiParseEnabled: boolean;
  protocolHref: string;
  boardHref: string;
};

type LoadBrojsRuntimeOptions = {
  importer?: (specifier: string) => Promise<unknown>;
  location?: BrojsLocationLike | null;
};

declare global {
  interface Window {
    System?: {
      import?: (specifier: string) => Promise<unknown>;
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseBooleanToken(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (value === 0) return false;
    if (value === 1) return true;
    return undefined;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'false' || normalized === '0' || normalized === 'off' || normalized === 'no') {
      return false;
    }
    if (normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes') {
      return true;
    }
  }
  return undefined;
}

export function resolveBooleanFeature(
  key: string,
  raw: unknown,
  search?: string,
  defaultValue = true,
): boolean {
  const effectiveSearch =
    search !== undefined ? search : typeof window !== 'undefined' ? window.location.search : '';

  if (effectiveSearch) {
    const params = new URLSearchParams(effectiveSearch);
    const queryValue = params.get(`ff_${key}`);
    if (queryValue !== null) {
      const parsedQuery = parseBooleanToken(queryValue);
      if (parsedQuery !== undefined) return parsedQuery;
    }
  }

  if (isRecord(raw)) {
    if (raw.on === false) return false;
    const parsedFieldValue = parseBooleanToken(raw.value);
    if (parsedFieldValue !== undefined) return parsedFieldValue;
    if (raw.on === true) return true;
    return defaultValue;
  }

  const parsedRaw = parseBooleanToken(raw);
  if (parsedRaw !== undefined) return parsedRaw;

  return defaultValue;
}

export function resolveSafeApiBaseUrl(
  configured: unknown,
  currentLocation?: BrojsLocationLike | null,
): string {
  const hostname =
    currentLocation?.hostname ??
    (typeof window !== 'undefined' ? window.location.hostname : '');
  const fallback = BROJS_HOSTS.has(hostname) ? DEFAULT_BROJS_API_BASE : '/api';

  if (typeof configured !== 'string') return fallback;
  const trimmed = configured.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;
    const normalized = trimmed.replace(/\/+$/, '');
    return normalized.length > 0 ? normalized : '/';
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' && parsed.origin === TRUSTED_API_ORIGIN) {
      const normalizedPath = parsed.pathname.replace(/\/+$/, '');
      return `${parsed.origin}${normalizedPath}`;
    }
  } catch {
    // Untrusted or malformed URL falls back safely.
  }

  return fallback;
}

function resolveSafeNavigationHref(configured: unknown, fallback: string): string {
  if (typeof configured !== 'string') return fallback;
  const trimmed = configured.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Malformed navigation URL falls back safely.
  }
  return fallback;
}

function unwrapVirtualModule(mod: unknown): BrojsVirtualModule | undefined {
  if (!isRecord(mod)) return undefined;
  if (
    typeof mod.getConfigValue === 'function'
    || typeof mod.getFeatureValue === 'function'
    || typeof mod.getFeatures === 'function'
    || typeof mod.getNavigationValue === 'function'
  ) {
    return mod as BrojsVirtualModule;
  }
  if (isRecord(mod.default)) {
    return mod.default as BrojsVirtualModule;
  }
  return undefined;
}

function safeCall<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

function readBrojsFeature(
  virtualModule: BrojsVirtualModule | undefined,
  followupMap: Record<string, unknown> | undefined,
  intakeMap: Record<string, unknown> | undefined,
  key: string,
): unknown {
  const followupValue =
    safeCall(() => virtualModule?.getFeatureValue?.('meetings-followup', key))
    ?? followupMap?.[key];
  if (followupValue !== undefined) return followupValue;
  if (isRecord(followupMap)) return false;

  const intakeValue =
    safeCall(() => virtualModule?.getFeatureValue?.('meetings-intake', key))
    ?? intakeMap?.[key];
  if (intakeValue !== undefined) return intakeValue;
  if (isRecord(intakeMap)) return false;

  return undefined;
}

export function resolveBrojsRuntimeFromModule(
  virtualModule: BrojsVirtualModule | undefined,
  currentLocation?: BrojsLocationLike | null,
): BrojsRuntimeConfig {
  const loc = currentLocation ?? (typeof window !== 'undefined' ? window.location : undefined);
  const hostname = loc?.hostname ?? '';
  const search = loc?.search ?? '';
  const isBrojs = BROJS_HOSTS.has(hostname);

  const rawApi =
    safeCall(() => virtualModule?.getConfigValue?.('meetings-followup.api'))
    ?? safeCall(() => virtualModule?.getConfigValue?.('meetings-intake.api'));

  const followupMap = safeCall(() => virtualModule?.getFeatures?.('meetings-followup'));
  const intakeMap = safeCall(() => virtualModule?.getFeatures?.('meetings-intake'));
  const rawMonetization = readBrojsFeature(virtualModule, followupMap, intakeMap, 'monetization');
  const rawAiParse = readBrojsFeature(virtualModule, followupMap, intakeMap, 'aiParse');

  const rawProtocolHref = safeCall(() =>
    virtualModule?.getNavigationValue?.('meetings-protocol.main'),
  );
  const rawBoardHref = safeCall(() =>
    virtualModule?.getNavigationValue?.('meetings-board.main'),
  );

  const fallbackProtocolHref = isBrojs ? '/meetings-intake' : '/';
  const fallbackBoardHref = isBrojs ? '/meetings-intake#/board' : '/board';

  return {
    apiBaseUrl: resolveSafeApiBaseUrl(rawApi, loc),
    monetizationEnabled: resolveBooleanFeature('monetization', rawMonetization, search, true),
    aiParseEnabled: resolveBooleanFeature('aiParse', rawAiParse, search, true),
    protocolHref: resolveSafeNavigationHref(rawProtocolHref, fallbackProtocolHref),
    boardHref: resolveSafeNavigationHref(rawBoardHref, fallbackBoardHref),
  };
}

export async function loadBrojsRuntime(
  options: LoadBrojsRuntimeOptions = {},
): Promise<BrojsRuntimeConfig> {
  const importer =
    options.importer
    ?? (typeof window !== 'undefined' && typeof window.System?.import === 'function'
      ? (specifier: string) => window.System!.import!(specifier)
      : undefined);

  const loaded = importer
    ? await importer(BROJS_VIRTUAL_MODULE_URL).catch(() => undefined)
    : undefined;

  return resolveBrojsRuntimeFromModule(unwrapVirtualModule(loaded), options.location);
}
