import type { MouseEvent } from 'react';
import { isBrojsHost } from '../data/sourceLinks';
import { appHref, isIsoDate, taskPath } from '../domain/dates';
import type { FollowupHorizon, MeetingSummary, Question, Task } from '../domain/types';
import type { FollowupContext } from './types';

export function formatDate(date?: string | null): string {
  return isIsoDate(date) ? date.split('-').reverse().join('.') : 'Срок не указан';
}

export function normalizePerson(value?: string | null): string {
  return typeof value === 'string' ? value.trim().toLocaleLowerCase('ru') : '';
}

export function isUnauthorized(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
}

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

export function getHorizonKpiLabel(horizon: FollowupHorizon): string {
  if (horizon === 'today') return 'На сегодня';
  if (horizon === '14d') return 'Ближайшие 14\u00a0дней';
  if (horizon === 'all') return 'Все предстоящие';
  return 'Ближайшие 7\u00a0дней';
}

export function getScopeTitle(
  meetingId: string | null,
  meetingTitles: ReadonlyMap<string, string>,
): string {
  if (meetingId === null) return 'Все встречи команды';
  if (meetingId === '__empty__') return 'Нет встреч';
  return meetingTitles.get(meetingId) || meetingId;
}

export function getBadgeMeta(
  context: FollowupContext | undefined,
  live: boolean,
  sandbox: boolean,
): { text: string; tone: 'team' | 'sandbox' | 'demo' } {
  const text = context?.badgeLabel ?? (sandbox ? 'Песочница' : live ? 'Команда' : 'Демо');
  const tone: 'team' | 'sandbox' | 'demo' = sandbox ? 'sandbox' : !live ? 'demo' : 'team';
  return { text, tone };
}

export function getFooterText(live: boolean, sandbox: boolean, timeZone: string): string | null {
  if (sandbox) {
    return 'Локальная песочница · Изменения сохраняются только в этом браузере и не синхронизируются с сервером.';
  }
  if (live) return null;
  return `Тестовые данные · ${timeZone} · Статусы вопросов сохраняются в этом браузере для этого адреса. После обновления тариф возвращается к Team, область — ко всем встречам.`;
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

export function buildMeetingSummaries(
  loadedMeetings: readonly MeetingSummary[],
  loadedTasks: readonly Task[],
  loadedQuestions: readonly Question[],
): MeetingSummary[] {
  const meetingMap = new Map<string, string>();
  for (const meeting of loadedMeetings) meetingMap.set(meeting.id, meeting.title);
  for (const task of loadedTasks) {
    if (!meetingMap.has(task.meetingId)) meetingMap.set(task.meetingId, task.meetingTitle || task.meetingId);
  }
  for (const question of loadedQuestions) {
    if (!meetingMap.has(question.meetingId)) {
      meetingMap.set(question.meetingId, question.meetingTitle || question.meetingId);
    }
  }
  return Array.from(meetingMap, ([id, title]) => ({ id, title }));
}
