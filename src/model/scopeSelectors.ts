import type { FollowupBilling } from './contextTypes';
import { selectMeetingItems } from './demoPlan';
import { normalizePerson } from './formatters';
import type { MeetingSummary, Task } from './types';

export type AccessSummary = {
  limit: number;
  used: number;
  remaining: number;
  teamOverview: boolean;
};

export function resolveAccessSummary(
  serverBilling: FollowupBilling | null,
  storeAccess: AccessSummary,
): AccessSummary {
  if (!serverBilling) return storeAccess;
  return {
    limit: serverBilling.monthlyRunsLimit,
    used: serverBilling.monthlyRunsUsed,
    remaining: Math.max(0, serverBilling.monthlyRunsLimit - serverBilling.monthlyRunsUsed),
    teamOverview: serverBilling.plan === 'team',
  };
}

export function resolveEffectiveScope(
  meetings: readonly MeetingSummary[],
  meetingSelection: string,
  teamOverview: boolean,
): { effectiveSelection: string; meetingId: string | null } {
  const hasSelectedMeeting = meetings.some((meeting) => meeting.id === meetingSelection);
  let effectiveSelection: string;
  if (!teamOverview && (meetingSelection === 'all' || !hasSelectedMeeting)) {
    effectiveSelection = meetings[0]?.id ?? '';
  } else if (meetingSelection === 'all' || hasSelectedMeeting) {
    effectiveSelection = meetingSelection;
  } else {
    effectiveSelection = 'all';
  }
  const meetingId = effectiveSelection === 'all' ? null : (effectiveSelection || '__empty__');
  return { effectiveSelection, meetingId };
}

export function collectAssignees(tasks: readonly Task[]): string[] {
  const map = new Map<string, string>();
  for (const task of tasks) {
    if (task.archived) continue;
    const name = task.assignee?.trim();
    if (!name) continue;
    const key = normalizePerson(name);
    if (key && !map.has(key)) map.set(key, name);
  }
  return [...map.values()];
}

export function filterTasksForScope(
  tasks: readonly Task[],
  meetingId: string | null,
  assigneeFilter: 'all' | 'mine' | string,
  currentUserId?: string,
  currentUserName?: string,
): Task[] {
  const scoped = selectMeetingItems(tasks, meetingId);
  if (assigneeFilter === 'all') return scoped;
  if (assigneeFilter === 'mine') {
    const normalizedCurrent = normalizePerson(currentUserName);
    return scoped.filter((task) =>
      currentUserId
        ? task.assigneeUserId === currentUserId
          || (Boolean(currentUserName) && normalizePerson(task.assignee) === normalizedCurrent)
        : Boolean(currentUserName) && normalizePerson(task.assignee) === normalizedCurrent,
    );
  }
  const target = normalizePerson(assigneeFilter);
  return scoped.filter((task) => normalizePerson(task.assignee) === target);
}
