import { readFeatureFlag, type BrojsVirtualModule } from '@replica/ui/runtime';

export const MONETIZATION_APPS = ['meetings-followup', 'meetings-intake'] as const;
export const AI_PARSE_APPS = [
  'meetings-followup',
  'meetings-protocol',
  'meetings-intake',
  'les',
  'Les',
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const safeCall = <T,>(fn: () => T): T | undefined => {
  try {
    return fn();
  } catch {
    return undefined;
  }
};

export function readBrojsFeature(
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
