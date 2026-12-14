import { createContext, useContext, type ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  loadBrojsRuntime,
  resolveBooleanFeature,
  resolveBrojsRuntimeFromModule,
  resolveSafeApiBaseUrl,
  type BrojsRuntimeConfig,
} from './brojsRuntime';
import Screen, { type FollowupContext } from './Screen';
import { FollowupEmotionProvider } from './theme';

export const contractVersion = 1 as const;

const BrojsRuntimeContext = createContext<BrojsRuntimeConfig | undefined>(undefined);

type StandaloneFollowupProps = {
  runtime?: BrojsRuntimeConfig;
};

function StandaloneFollowup({ runtime }: StandaloneFollowupProps = {}) {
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

export default { default: StandaloneFollowup };

let standaloneRoot: Root | undefined;
let standaloneMountGeneration = 0;

function isHtmlElement(value: unknown): value is HTMLElement {
  return (
    typeof value === 'object'
    && value !== null
    && (value as { nodeType?: unknown }).nodeType === 1
  );
}

export function mount(
  element: HTMLElement,
  context?: FollowupContext,
): { unmount: () => void };
export function mount(
  Component: ComponentType,
  element: HTMLElement,
): void;
export function mount(arg1: unknown, arg2?: unknown): { unmount: () => void } | void {
  if (isHtmlElement(arg1)) {
    const context = arg2 as FollowupContext | undefined;
    const loc = typeof window !== 'undefined' ? window.location : undefined;
    const apiBaseUrl =
      context?.apiBaseUrl !== undefined
        ? resolveSafeApiBaseUrl(context.apiBaseUrl, loc)
        : undefined;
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

    const root = createRoot(arg1);
    const effectiveMode = resolvedContext?.services ? undefined : (resolvedContext?.mode ?? 'stand');
    root.render(
      <FollowupEmotionProvider>
        <Screen
          mode={effectiveMode}
          context={resolvedContext}
          monetizationEnabled={monetizationEnabled}
          aiParseEnabled={aiParseEnabled}
        />
      </FollowupEmotionProvider>,
    );
    return { unmount: () => root.unmount() };
  }

  if (typeof arg1 === 'function' && isHtmlElement(arg2)) {
    unmount();
    const generation = ++standaloneMountGeneration;
    const Component = arg1 as ComponentType<StandaloneFollowupProps>;
    const root = createRoot(arg2);
    standaloneRoot = root;

    const renderWithRuntime = (runtime: BrojsRuntimeConfig) => {
      root.render(
        <FollowupEmotionProvider>
          <BrojsRuntimeContext.Provider value={runtime}>
            <Component runtime={runtime} />
          </BrojsRuntimeContext.Provider>
        </FollowupEmotionProvider>,
      );
    };

    const hasSystemImport =
      typeof window !== 'undefined' && typeof window.System?.import === 'function';

    if (hasSystemImport) {
      void loadBrojsRuntime().then((runtime) => {
        if (standaloneMountGeneration !== generation || standaloneRoot !== root) return;
        renderWithRuntime(runtime);
      });
    } else {
      renderWithRuntime(resolveBrojsRuntimeFromModule(undefined));
    }
  }
}

export function unmount(): void {
  standaloneMountGeneration += 1;
  standaloneRoot?.unmount();
  standaloneRoot = undefined;
}
