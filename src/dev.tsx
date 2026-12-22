import { createRoot } from 'react-dom/client';
import { resolveBooleanFeature, resolveSafeApiBaseUrl } from './brojsRuntime';
import Screen from './Screen';
import { FollowupEmotionProvider } from './theme';

const search = window.location.search;
const params = new URLSearchParams(search);
const mode = params.get('mode') === 'stand' ? 'stand' : 'demo';
const monetizationEnabled = resolveBooleanFeature('monetization', undefined, search, true);
const aiParseEnabled = resolveBooleanFeature('aiParse', undefined, search, true);
const apiBaseUrl = resolveSafeApiBaseUrl(undefined, window.location);

createRoot(document.getElementById('app')!, { identifierPrefix: 'replica-followup-' }).render(
  <FollowupEmotionProvider>
    <Screen
      mode={mode}
      monetizationEnabled={monetizationEnabled}
      aiParseEnabled={aiParseEnabled}
      context={{
        basePath: '/',
        mode,
        apiBaseUrl,
        flags: { monetization: monetizationEnabled, aiParse: aiParseEnabled },
      }}
    />
  </FollowupEmotionProvider>,
);
