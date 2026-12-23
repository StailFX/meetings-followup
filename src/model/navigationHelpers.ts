import { isBrojsHost } from '@replica/ui/runtime';
import type { MouseEvent } from 'react';
import type { FollowupContext } from './contextTypes';
import { appHref, taskPath } from './dates';

export function readQuestionIdParam(route?: string): string | null {
  const sources = [
    route && route.includes('?') ? route.slice(route.indexOf('?')) : '',
    typeof window !== 'undefined' ? window.location.search : '',
    typeof window !== 'undefined' && window.location.hash.includes('?')
      ? window.location.hash.slice(window.location.hash.indexOf('?'))
      : '',
  ];
  for (const query of sources) {
    if (!query) continue;
    const id = new URLSearchParams(query).get('questionId')?.trim();
    if (id) return id;
  }
  return null;
}

export function isPlainPrimaryClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return !(
    event.defaultPrevented
    || event.button !== 0
    || event.metaKey
    || event.ctrlKey
    || event.shiftKey
    || event.altKey
  );
}

export function scrollToScreenSection(origin: Element, sectionId: string): boolean {
  const section = origin.closest('.rf-screen')?.querySelector<HTMLElement>(`#${sectionId}`);
  if (!section) return false;
  section.focus({ preventScroll: true });
  section.scrollIntoView?.({
    block: 'start',
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
  });
  return true;
}

export function getStandaloneNavHrefs(context?: FollowupContext): {
  intakeHref: string;
  boardHref: string;
} {
  const brojs = !context?.navigate && isBrojsHost();
  return {
    intakeHref: context?.protocolHref ?? (brojs ? '/meetings-intake' : appHref(context?.basePath, '/')),
    boardHref: context?.boardHref ?? (brojs ? '/meetings-intake#/board' : appHref(context?.basePath, '/board')),
  };
}

export function getTaskBoardBrojsHref(
  taskId: string,
  context: FollowupContext | undefined,
  isStand?: boolean,
): string | null {
  return isStand && !context?.navigate && isBrojsHost() ? `/meetings-intake#${taskPath(taskId)}` : null;
}

export function getLoginHref(context?: FollowupContext): string {
  return isBrojsHost() ? '/les#/login' : appHref(context?.basePath, '/login');
}
