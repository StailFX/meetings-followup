import type { ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import Screen, { type FollowupContext } from './Screen';

export const contractVersion = 1 as const;

function StandaloneFollowup() {
  return <Screen mode="stand" />;
}

export default { default: StandaloneFollowup };

let standaloneRoot: Root | undefined;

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
    const root = createRoot(arg1);
    const effectiveMode = context?.services ? undefined : (context?.mode ?? 'stand');
    root.render(<Screen mode={effectiveMode} context={context} />);
    return { unmount: () => root.unmount() };
  }
  if (typeof arg1 === 'function' && isHtmlElement(arg2)) {
    unmount();
    const Component = arg1 as ComponentType;
    standaloneRoot = createRoot(arg2);
    standaloneRoot.render(<Component />);
  }
}

export function unmount(): void {
  standaloneRoot?.unmount();
  standaloneRoot = undefined;
}
