import { isIsoDate, todayIsoDate } from './dates';
import type {
  FollowupHorizon,
  FollowupUrgency,
  Question,
  Task,
  UnconfirmedTaskItem,
} from './types';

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
    (task): task is Task & { dueDate: string } => task.assignmentState === 'accepted'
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
    overdue: active.filter((task) => task.dueDate < baseDate),
    upcoming: active.filter((task) =>
      horizon === 'all'
        ? task.dueDate >= baseDate
        : task.dueDate >= baseDate && task.dueDate <= lastDay,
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
