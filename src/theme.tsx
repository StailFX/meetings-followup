import createCache, { type EmotionCache } from '@emotion/cache';
import { CacheProvider, ThemeProvider } from '@emotion/react';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

export const followupPalette = {
  pine: '#103f36',
  pineHover: '#185448',
  pineDeep: '#0a2b25',
  lime: '#d8f6a2',
  bg: '#f6f7f1',
  surface: '#ffffff',
  surfaceSoft: '#fafbf8',
  ink: '#172e29',
  muted: '#526961',
  coral: '#c94a3d',
  amber: '#c8841d',
  line: 'rgba(16, 63, 54, 0.10)',
  lineStrong: 'rgba(16, 63, 54, 0.18)',
} as const;

export const followupTheme = {
  ...followupPalette,
  colors: followupPalette,
  shadows: {
    sm: '0 1px 2px rgba(16, 63, 54, 0.04), 0 6px 18px -6px rgba(16, 63, 54, 0.07)',
    md: '0 1px 2px rgba(16, 63, 54, 0.04), 0 10px 26px -10px rgba(16, 63, 54, 0.09)',
    hover: '0 2px 6px rgba(16, 63, 54, 0.06), 0 12px 28px -10px rgba(16, 63, 54, 0.14)',
  },
} as const;

export type FollowupTheme = typeof followupTheme;

declare module '@emotion/react' {
  export interface Theme extends FollowupTheme {}
}

export function createFollowupEmotionCache(): EmotionCache {
  return createCache({ key: 'rf' });
}

let defaultFollowupCache: EmotionCache | undefined;

function getDefaultFollowupCache(): EmotionCache {
  if (!defaultFollowupCache) {
    defaultFollowupCache = createFollowupEmotionCache();
  }
  return defaultFollowupCache;
}

const FollowupProviderContext = createContext(false);

export function FollowupEmotionProvider({
  children,
  cache,
}: {
  children: ReactNode;
  cache?: EmotionCache;
}) {
  const hasParentProvider = useContext(FollowupProviderContext);
  const resolvedCache = useMemo(
    () => (hasParentProvider && !cache ? null : (cache ?? getDefaultFollowupCache())),
    [cache, hasParentProvider],
  );

  if (!resolvedCache) {
    return <>{children}</>;
  }

  return (
    <FollowupProviderContext.Provider value={true}>
      <CacheProvider value={resolvedCache}>
        <ThemeProvider theme={followupTheme}>{children}</ThemeProvider>
      </CacheProvider>
    </FollowupProviderContext.Provider>
  );
}
