import { formatRuIsoDate, isIsoDate } from './dates';
import type { DigestBullet, FollowupHorizon, Task } from './types';

export const HORIZON_DIGEST_LABELS: Record<FollowupHorizon, string> = {
  today: 'на сегодня',
  '7d': 'на ближайшие 7 дней',
  '14d': 'на ближайшие 14 дней',
  all: 'по всем срокам',
};

export function cleanDigestText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

export function truncateDigestText(text: string, limit: number): string {
  const cleaned = cleanDigestText(text);
  if (cleaned.length <= limit) return cleaned;
  if (limit <= 1) return cleaned.slice(0, limit);
  return `${cleaned.slice(0, limit - 1).trimEnd()}…`;
}

export function makeTaskDigestBullet(prefix: string, task: Task): DigestBullet {
  const title = truncateDigestText(task.title || 'Задача', 220);
  const assignee = cleanDigestText(task.assignee) || 'исполнитель не указан';
  const due = isIsoDate(task.dueDate) ? formatRuIsoDate(task.dueDate) : '';
  const text = `${prefix}${due ? ` (${due})` : ''}: ${title} — ${assignee}`;
  return {
    text: truncateDigestText(text, 400),
    ref: { kind: 'task', id: task.id, meetingId: task.meetingId },
  };
}

export function formatDigestShareText(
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
