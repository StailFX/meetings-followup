export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type AssignmentState = 'pending' | 'accepted' | 'rejected';
export type QuestionStatus = 'open' | 'closed';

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
      && (task.status === 'todo' || task.status === 'in_progress')
      && isIsoDate(task.dueDate),
  );

  return {
    overdue: active.filter((task) => task.dueDate! < baseDate),
    upcoming: active.filter(
      (task) => task.dueDate! >= baseDate && task.dueDate! <= lastDay,
    ),
    openQuestions: questions.filter((question) => question.status === 'open'),
  };
}
