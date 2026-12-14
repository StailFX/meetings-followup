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

export type Task = {
  id: string;
  meetingId: string;
  meetingTitle?: string;
  runId?: string;
  segmentId?: string;
  title: string;
  assignee?: string | null;
  dueDate?: string | null;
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
  revision?: number;
  source?: SourceRef | null;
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
) {
  // asOfDate — календарная дата команды в формате YYYY-MM-DD.
  const baseDate = isIsoDate(asOfDate) ? asOfDate : todayIsoDate();
  const end = new Date(`${baseDate}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 6);
  const lastDay = end.toISOString().slice(0, 10);

  const active = tasks.filter(
    (task) => task.assignmentState === 'accepted'
      && isActiveTaskStatus(task.status)
      && isIsoDate(task.dueDate),
  );

  const unconfirmed: UnconfirmedTaskItem[] = tasks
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
    upcoming: active.filter(
      (task) => task.dueDate! >= baseDate && task.dueDate! <= lastDay,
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
