import { createContext, useContext } from 'react';
import type { BrojsRuntimeConfig } from '../brojsRuntime';
import Screen from '../Screen';
import { FollowupEmotionProvider } from '../theme';

export const BrojsRuntimeContext = createContext<BrojsRuntimeConfig | undefined>(undefined);

export type StandaloneFollowupProps = {
  runtime?: BrojsRuntimeConfig;
};

export function StandaloneFollowup({ runtime }: StandaloneFollowupProps = {}) {
  const contextRuntime = useContext(BrojsRuntimeContext);
  const effective = runtime ?? contextRuntime;

  return (
    <FollowupEmotionProvider>
      <Screen
        mode="stand"
        monetizationEnabled={effective?.monetizationEnabled ?? true}
        aiParseEnabled={effective?.aiParseEnabled ?? true}
        context={{
          mode: 'stand',
          apiBaseUrl: effective?.apiBaseUrl,
          protocolHref: effective?.protocolHref,
          boardHref: effective?.boardHref,
          flags: effective
            ? {
                monetization: effective.monetizationEnabled,
                aiParse: effective.aiParseEnabled,
              }
            : undefined,
        }}
      />
    </FollowupEmotionProvider>
  );
}
