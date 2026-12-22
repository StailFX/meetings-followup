import type { FollowupSummary } from './classify';
import { formatRuIsoDate, isIsoDate, todayIsoDate } from './dates';
import type { DigestBullet, FollowupDigest, FollowupHorizon, Task } from './types';

function cleanDigestText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function truncateDigestText(text: string, limit: number): string {
  const cleaned = cleanDigestText(text);
  if (cleaned.length <= limit) return cleaned;
  if (limit <= 1) return cleaned.slice(0, limit);
  return `${cleaned.slice(0, limit - 1).trimEnd()}…`;
}

function makeTaskDigestBullet(prefix: string, task: Task): DigestBullet {
  const title = truncateDigestText(task.title || 'Задача', 220);
  const assignee = cleanDigestText(task.assignee) || 'исполнитель не указан';
  const due = isIsoDate(task.dueDate) ? formatRuIsoDate(task.dueDate) : '';
  const text = `${prefix}${due ? ` (${due})` : ''}: ${title} — ${assignee}`;
  return {
    text: truncateDigestText(text, 400),
    ref: { kind: 'task', id: task.id, meetingId: task.meetingId },
  };
}

function formatDigestShareText(
  scopeTitle: string,
  asOfDate: string,
  headline: string,
  risks: readonly DigestBullet[],
  nextSteps: readonly DigestBullet[],
  highlights: readonly DigestBullet[],
): string {
  const dateLabel = formatRuIsoDate(asOfDate);
  const lines = [`Сводка: ${scopeTitle} (${dateLabel})`, headline];
  const groups: ReadonlyArray<readonly [string, readonly DigestBullet[]]> = [
    ['Риски:', risks],
    ['Ближайшие шаги:', nextSteps],
    ['Фокус и вопросы:', highlights],
  ];
  for (const [label, bullets] of groups) {
    if (bullets.length > 0) {
      lines.push('', label, ...bullets.map((bullet) => `- ${bullet.text}`));
    }
  }
  return lines.join('\n').trim();
}

const HORIZON_DIGEST_LABELS: Record<FollowupHorizon, string> = {
  today: 'на сегодня',
  '7d': 'на ближайшие 7 дней',
  '14d': 'на ближайшие 14 дней',
  all: 'по всем срокам',
};

/** Собирает детерминированный дайджест локально для демо и песочницы без сетевых запросов. */
export function buildLocalDigest(
  followup: FollowupSummary,
  scopeTitle: string,
  asOfDate: string,
  horizon: FollowupHorizon = '7d',
): FollowupDigest {
  const normalizedDate = isIsoDate(asOfDate) ? asOfDate : todayIsoDate();
  const normalizedScope = cleanDigestText(scopeTitle) || 'Все встречи команды';
  const dateLabel = formatRuIsoDate(normalizedDate);
  const horizonLabel = HORIZON_DIGEST_LABELS[horizon] ?? HORIZON_DIGEST_LABELS['7d'];

  const overdue = [...followup.overdue].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  const upcoming = [...followup.upcoming].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));

  const hasItems =
    overdue.length > 0
    || followup.unconfirmed.length > 0
    || upcoming.length > 0
    || followup.openQuestions.length > 0;

  const headline = truncateDigestText(
    hasItems
      ? `На ${dateLabel}: просрочено ${overdue.length}, без подтверждения ${followup.unconfirmed.length}, ${horizonLabel} — ${upcoming.length}, открытых вопросов — ${followup.openQuestions.length}.`
      : `На ${dateLabel}: критичных рисков, просрочек и открытых вопросов нет.`,
    220,
  );

  const risks: DigestBullet[] = [];
  for (const task of overdue) {
    if (risks.length >= 5) break;
    risks.push(makeTaskDigestBullet('Просрочено', task));
  }
  for (const task of followup.rejected) {
    if (risks.length >= 5) break;
    risks.push(makeTaskDigestBullet('Отклонено исполнителем', task));
  }

  const nextSteps: DigestBullet[] = [];
  for (const task of followup.pending) {
    if (nextSteps.length >= 5) break;
    nextSteps.push(makeTaskDigestBullet('Ждёт подтверждения', task));
  }
  for (const task of upcoming) {
    if (nextSteps.length >= 5) break;
    nextSteps.push(makeTaskDigestBullet('Ближайший срок', task));
  }

  const highlights: DigestBullet[] = followup.openQuestions.slice(0, 5).map((question) => ({
    text: truncateDigestText(
      `Открытый вопрос: ${truncateDigestText(question.text || 'Открытый вопрос', 320)}`,
      400,
    ),
    ref: { kind: 'question', id: question.id, meetingId: question.meetingId },
  }));

  return {
    scopeTitle: normalizedScope,
    asOfDate: normalizedDate,
    headline,
    highlights,
    risks,
    nextSteps,
    shareText: formatDigestShareText(
      normalizedScope,
      normalizedDate,
      headline,
      risks,
      nextSteps,
      highlights,
    ),
    mode: 'manual',
    agentMeta: { attempts: 0, repairs: 0, durationMs: 0 },
  };
}
