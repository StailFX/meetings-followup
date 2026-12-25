import type { FollowupContext, FollowupServices } from './contextTypes';
import { isIsoDate } from './dates';
import type { FollowupHorizon, MeetingSummary, Question, Task } from './types';

export function formatDate(date?: string | null): string {
  return isIsoDate(date) ? date.split('-').reverse().join('.') : 'Срок не указан';
}

export function normalizePerson(value?: string | null): string {
  return typeof value === 'string' ? value.trim().toLocaleLowerCase('ru') : '';
}

export function isUnauthorized(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 401;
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

export async function fetchLiveFollowupSnapshot(services: FollowupServices, signal?: AbortSignal) {
  const [tasks, questions, meetings] = await Promise.all([
    services.listTasks(signal),
    services.listQuestions(signal),
    services.listMeetings
      ? services.listMeetings(signal).catch((err: unknown) => {
          if (isUnauthorized(err) || signal?.aborted) throw err;
          return [];
        })
      : Promise.resolve([]),
  ]);
  return {
    tasks,
    questions: [...questions],
    meetings: buildMeetingSummaries(meetings, tasks, questions),
  };
}
