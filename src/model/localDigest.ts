import type { FollowupSummary } from './classify';
import { formatRuIsoDate, isIsoDate, todayIsoDate } from './dates';
import {
  cleanDigestText,
  formatDigestShareText,
  HORIZON_DIGEST_LABELS,
  makeTaskDigestBullet,
  truncateDigestText,
} from './digestFormatting';
import type { DigestBullet, FollowupDigest, FollowupHorizon, Task } from './types';

function collectTaskBullets(
  groups: ReadonlyArray<readonly [string, readonly Task[]]>,
  limit = 5,
): DigestBullet[] {
  const bullets: DigestBullet[] = [];
  for (const [prefix, tasks] of groups) {
    for (const task of tasks) {
      if (bullets.length >= limit) return bullets;
      bullets.push(makeTaskDigestBullet(prefix, task));
    }
  }
  return bullets;
}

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

  const risks = collectTaskBullets([
    ['Просрочено', overdue],
    ['Отклонено исполнителем', followup.rejected],
  ]);
  const nextSteps = collectTaskBullets([
    ['Ждёт подтверждения', followup.pending],
    ['Ближайший срок', upcoming],
  ]);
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
