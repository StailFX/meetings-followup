import type { ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  loadBrojsRuntime,
  resolveBrojsRuntimeFromModule,
  type BrojsRuntimeConfig,
} from './brojsRuntime';
import {
  BrojsRuntimeContext,
  StandaloneFollowup,
  type StandaloneFollowupProps,
} from './components/StandaloneFollowup';
import { isHtmlElement, resolveEmbeddedMountOptions } from './model/mountOptions';
import Screen, { type FollowupContext } from './Screen';
import { FollowupEmotionProvider } from './theme';

export const contractVersion = 1 as const;

export default { default: StandaloneFollowup };

let standaloneRoot: Root | undefined;
let standaloneMountGeneration = 0;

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
    const { resolvedContext, effectiveMode, monetizationEnabled, aiParseEnabled } =
      resolveEmbeddedMountOptions(arg2 as FollowupContext | undefined);
    const root = createRoot(arg1, { identifierPrefix: 'replica-followup-' });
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
    const root = createRoot(arg2, { identifierPrefix: 'replica-followup-' });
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
