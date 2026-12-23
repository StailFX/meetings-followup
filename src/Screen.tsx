import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import { resolveBooleanFeature } from './brojsRuntime';
import { FollowupView } from './components/FollowupView';
import { StandScreen } from './components/StandScreen';
import type { ScreenProps } from './model/contextTypes';
import { createFollowupStore, setMonetizationEnabled, setUsedRunsCount } from './store';
import { FollowupEmotionProvider } from './theme';

export type {
  FollowupAppConfig,
  FollowupAuth,
  FollowupAuthUser,
  FollowupBilling,
  FollowupContext,
  FollowupServices,
  ScreenProps,
} from './model/contextTypes';

export default function Screen({
  mode,
  context,
  monetizationEnabled,
  aiParseEnabled,
  usedRunsCount,
}: ScreenProps = {}) {
  const effectiveMonetization = monetizationEnabled ?? context?.flags?.monetization ?? true;
  const effectiveAiParse =
    aiParseEnabled !== undefined
      ? aiParseEnabled
      : resolveBooleanFeature(
          'aiParse',
          context?.flags?.aiParse,
          typeof window !== 'undefined' ? window.location.search : '',
          true,
        );
  const [store] = useState(() =>
    createFollowupStore({
      monetizationEnabled: effectiveMonetization,
      usedRunsCount: usedRunsCount ?? 0,
    }),
  );

  useEffect(() => {
    store.dispatch(setMonetizationEnabled(effectiveMonetization));
  }, [store, effectiveMonetization]);

  useEffect(() => {
    store.dispatch(setUsedRunsCount(usedRunsCount ?? 0));
  }, [store, usedRunsCount]);

  const effectiveMode = context?.services ? 'demo' : (mode ?? context?.mode ?? 'demo');

  return (
    <FollowupEmotionProvider>
      <Provider store={store}>
        {effectiveMode === 'stand' ? (
          <StandScreen
            context={context}
            aiParseEnabled={effectiveAiParse}
            explicitUsedRunsCount={usedRunsCount}
          />
        ) : (
          <FollowupView
            context={context}
            aiParseEnabled={effectiveAiParse}
            explicitUsedRunsCount={usedRunsCount}
          />
        )}
      </Provider>
    </FollowupEmotionProvider>
  );
}
