import createCache, { type EmotionCache } from '@emotion/cache';
import { CacheProvider, ThemeProvider } from '@emotion/react';
import { createMfeThemePalette, mfePalette, tokens } from '@replica/ui';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

export const followupTheme = createMfeThemePalette({
  colors: {
    ...mfePalette,
    bg: '#f6f7f1',
    pineMuted: '#37564e',
    dangerInk: '#9c342b',
    warnInk: '#8a560f',
    successBg: '#eaf5e1',
    successInk: '#19442e',
  },
  fonts: {
    sans: tokens.font.sans,
    serif: tokens.font.serif,
    pageTitle: tokens.font.pageTitle,
  },
});

export const followupPalette = followupTheme.colors;

export type FollowupTheme = typeof followupTheme;

declare module '@emotion/react' {
  export interface Theme extends FollowupTheme {}
}

export function createFollowupEmotionCache(): EmotionCache {
  return createCache({ key: 'rf' });
}

let browserFollowupCache: EmotionCache | undefined;

function getDefaultFollowupCache(): EmotionCache {
  if (typeof document === 'undefined') {
    return createFollowupEmotionCache();
  }
  browserFollowupCache ??= createFollowupEmotionCache();
  return browserFollowupCache;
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
