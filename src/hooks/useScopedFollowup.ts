import { useMemo } from 'react';
import { getFollowup } from '../model/classify';
import type { FollowupContext } from '../model/contextTypes';
import { selectMeetingItems } from '../model/demoPlan';
import { collectAssignees, filterTasksForScope, resolveEffectiveScope } from '../model/scopeSelectors';
import type { FollowupHorizon, MeetingSummary, Question, Task } from '../model/types';

type UseScopedFollowupOptions = {
  context?: FollowupContext;
  meetings: readonly MeetingSummary[];
  tasks: readonly Task[];
  questions: readonly Question[];
  meetingSelection: string;
  teamOverview: boolean;
  assigneeFilter: string;
  asOfDate: string;
  horizon: FollowupHorizon;
};

export function useScopedFollowup({
  context,
  meetings,
  tasks,
  questions,
  meetingSelection,
  teamOverview,
  assigneeFilter,
  asOfDate,
  horizon,
}: UseScopedFollowupOptions) {
  const meetingTitles = useMemo(() => new Map(meetings.map((m) => [m.id, m.title])), [meetings]);
  const { effectiveSelection, meetingId } = resolveEffectiveScope(meetings, meetingSelection, teamOverview);

  const authUser = context?.auth?.user;
  const currentUserId = typeof authUser?.id === 'string' ? authUser.id : undefined;
  const currentUserName = (typeof authUser?.name === 'string' ? authUser.name : context?.actor) || undefined;
  const assigneeChoices = useMemo(() => collectAssignees(tasks), [tasks]);
  const scopedTasks = useMemo(
    () => filterTasksForScope(tasks, meetingId, assigneeFilter, currentUserId, currentUserName),
    [assigneeFilter, currentUserId, currentUserName, tasks, meetingId],
  );
  const scopedQuestions = useMemo(() => selectMeetingItems(questions, meetingId), [questions, meetingId]);
  const followupSummary = useMemo(
    () => getFollowup(scopedTasks, scopedQuestions, asOfDate, horizon),
    [scopedTasks, scopedQuestions, asOfDate, horizon],
  );
  const closedQuestions = useMemo(
    () => scopedQuestions.filter((q) => q.status === 'closed'),
    [scopedQuestions],
  );
  const questionsById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  return {
    meetingTitles,
    effectiveSelection,
    meetingId,
    assigneeChoices,
    hasCurrentUser: Boolean(currentUserId || currentUserName),
    followupSummary,
    closedQuestions,
    questionsById,
  };
}
