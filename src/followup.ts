export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type AssignmentState = 'pending' | 'accepted' | 'rejected';
export type QuestionStatus = 'open' | 'closed';
export type FollowupUrgency = 'overdue' | 'soon' | 'normal';

export type UnconfirmedTaskItem = {
  task: Task;
  assignmentState: 'pending' | 'rejected';
  urgency: FollowupUrgency;
};

export type SourceRef = {
  meetingId: string;
  segmentId: string;
};

export type MeetingSummary = {
  id: string;
  title: string;
};

export type FollowupHorizon = 'today' | '7d' | '14d' | 'all';

export type Task = {
  id: string;
  meetingId: string;
  meetingTitle?: string;
  runId?: string;
  segmentId?: string;
  title: string;
  assignee?: string | null;
  assigneeUserId?: string | null;
  dueDate?: string | null;
  rejectionReason?: string | null;
  archived?: boolean;
  status: TaskStatus | string;
  assignmentState?: AssignmentState | string;
  revision?: number;
  source?: SourceRef | null;
};

export type Question = {
  id: string;
  meetingId: string;
  meetingTitle?: string;
  runId?: string;
  segmentId?: string;
  text: string;
  status: QuestionStatus | string;
  answer?: string | null;
  closedAt?: string | null;
  closedBy?: string | null;
  revision?: number;
  source?: SourceRef | null;
};

export type DigestRef = {
  kind: 'task' | 'question';
  id: string;
  meetingId: string;
};

export type DigestBullet = {
  text: string;
  ref?: DigestRef | null;
};

export type DigestMode = 'live' | 'manual' | 'fallback';

export type DigestAgentMeta = {
  model?: string;
  attempts: number;
  repairs: number;
  durationMs: number;
  tokens?: {
    prompt: number;
    completion: number;
    total: number;
  };
};

export type FollowupDigest = {
  scopeTitle: string;
  asOfDate: string;
  headline: string;
  highlights: DigestBullet[];
  risks: DigestBullet[];
  nextSteps: DigestBullet[];
  shareText: string;
  mode: DigestMode;
  fallbackReason?: string;
  savedAt?: string;
  agentMeta?: DigestAgentMeta;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE.test(value);
}

export function todayIsoDate(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function sourcePath(source: SourceRef): string {
  return `/sources/${encodeURIComponent(source.meetingId)}/segments/${encodeURIComponent(source.segmentId)}`;
}

export function taskPath(taskId: string): string {
  return `/board/tasks/${encodeURIComponent(taskId)}`;
}

export function appHref(basePath: string | undefined, route: string): string {
  return `${(basePath ?? '/').replace(/\/$/, '')}${route}`;
}

function isActiveTaskStatus(status: Task['status']): boolean {
  return status === 'todo' || status === 'in_progress';
}

function getUnconfirmedUrgency(
  dueDate: Task['dueDate'],
  baseDate: string,
  lastDay: string,
): FollowupUrgency {
  if (!isIsoDate(dueDate)) return 'normal';
  if (dueDate < baseDate) return 'overdue';
  if (dueDate <= lastDay) return 'soon';
  return 'normal';
}

function getUnconfirmedRank(item: UnconfirmedTaskItem): number {
  if (item.urgency === 'overdue') return item.assignmentState === 'rejected' ? 0 : 1;
  if (item.assignmentState === 'rejected') return item.urgency === 'soon' ? 2 : 3;
  return item.urgency === 'soon' ? 4 : 5;
}

function compareUnconfirmed(a: UnconfirmedTaskItem, b: UnconfirmedTaskItem): number {
  const rankDiff = getUnconfirmedRank(a) - getUnconfirmedRank(b);
  if (rankDiff !== 0) return rankDiff;
  const aDate = isIsoDate(a.task.dueDate) ? a.task.dueDate : null;
  const bDate = isIsoDate(b.task.dueDate) ? b.task.dueDate : null;
  if (aDate && bDate) return aDate.localeCompare(bDate);
  if (aDate) return -1;
  if (bDate) return 1;
  return 0;
}

export function getFollowup(
  tasks: readonly Task[],
  questions: readonly Question[],
  asOfDate: string,
  horizon: FollowupHorizon = '7d',
) {
  // asOfDate — календарная дата команды в формате YYYY-MM-DD.
  const baseDate = isIsoDate(asOfDate) ? asOfDate : todayIsoDate();
  const daysSpan = horizon === 'today' ? 0 : horizon === '14d' ? 13 : 6;
  const end = new Date(`${baseDate}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + daysSpan);
  const lastDay = end.toISOString().slice(0, 10);

  const nonArchived = tasks.filter((task) => !task.archived);

  const active = nonArchived.filter(
    (task) => task.assignmentState === 'accepted'
      && isActiveTaskStatus(task.status)
      && isIsoDate(task.dueDate),
  );

  const unconfirmed: UnconfirmedTaskItem[] = nonArchived
    .filter(
      (task): task is Task & { assignmentState: 'pending' | 'rejected' } =>
        (task.assignmentState === 'pending' || task.assignmentState === 'rejected')
        && isActiveTaskStatus(task.status),
    )
    .map((task) => ({
      task,
      assignmentState: task.assignmentState,
      urgency: getUnconfirmedUrgency(task.dueDate, baseDate, lastDay),
    }))
    .sort(compareUnconfirmed);

  return {
    overdue: active.filter((task) => task.dueDate! < baseDate),
    upcoming: active.filter((task) =>
      horizon === 'all'
        ? task.dueDate! >= baseDate
        : task.dueDate! >= baseDate && task.dueDate! <= lastDay,
    ),
    openQuestions: questions.filter((question) => question.status === 'open'),
    unconfirmed,
    pending: unconfirmed
      .filter((item) => item.assignmentState === 'pending')
      .map((item) => item.task),
    rejected: unconfirmed
      .filter((item) => item.assignmentState === 'rejected')
      .map((item) => item.task),
  };
}

export type FollowupSummary = ReturnType<typeof getFollowup>;

function cleanDigestText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function truncateDigestText(text: string, limit: number): string {
  const cleaned = cleanDigestText(text);
  if (cleaned.length <= limit) return cleaned;
  if (limit <= 1) return cleaned.slice(0, limit);
  return `${cleaned.slice(0, limit - 1).trimEnd()}…`;
}

function formatRuDate(isoDate: string): string {
  if (!isIsoDate(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-');
  return `${day}.${month}.${year}`;
}

function makeTaskDigestBullet(prefix: string, task: Task): DigestBullet {
  const title = truncateDigestText(task.title || 'Задача', 220);
  const assignee = cleanDigestText(task.assignee) || 'исполнитель не указан';
  const due = isIsoDate(task.dueDate) ? formatRuDate(task.dueDate) : '';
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
  const dateLabel = formatRuDate(asOfDate);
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

/** Собирает детерминированный дайджест локально для демо и песочницы без сетевых запросов. */
export function buildLocalDigest(
  followup: FollowupSummary,
  scopeTitle: string,
  asOfDate: string,
): FollowupDigest {
  const normalizedDate = isIsoDate(asOfDate) ? asOfDate : todayIsoDate();
  const normalizedScope = cleanDigestText(scopeTitle) || 'Все встречи команды';
  const dateLabel = formatRuDate(normalizedDate);

  const overdue = [...followup.overdue].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  const upcoming = [...followup.upcoming].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));

  const hasItems =
    overdue.length > 0
    || followup.unconfirmed.length > 0
    || upcoming.length > 0
    || followup.openQuestions.length > 0;

  const headline = truncateDigestText(
    hasItems
      ? `На ${dateLabel}: просрочено ${overdue.length}, без подтверждения ${followup.unconfirmed.length}, ближайшие 7 дней — ${upcoming.length}, открытых вопросов — ${followup.openQuestions.length}.`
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
