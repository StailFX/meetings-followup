import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { selectMeetingItems, type DemoPlan } from '../demoPlan';
import { getFollowup } from '../domain/classify';
import { isIsoDate, todayIsoDate } from '../domain/dates';
import type { FollowupHorizon } from '../domain/types';
import {
  selectBusyQuestionId,
  selectEntitlements,
  selectError,
  selectMeetingScope,
  selectMeetingSelectionValue,
  selectMonetizationEnabled,
  selectPlanId,
  setPlanId,
  useFollowupDispatch,
  useFollowupSelector,
} from '../store';
import { demoAsOfDate, demoTimeZone } from './demoData';
import {
  getBadgeMeta,
  getFooterText,
  getHorizonKpiLabel,
  getScopeTitle,
  readQuestionIdParam,
} from './formatters';
import { canAddToAgenda, canEditQuestions, canManagePlan } from './permissions';
import {
  collectAssignees,
  filterTasksForScope,
  resolveAccessSummary,
  resolveEffectiveScope,
} from './scopeSelectors';
import type { FollowupViewProps } from './types';
import { useFollowupData } from './useFollowupData';
import { useFollowupDigest } from './useFollowupDigest';

export function useFollowupViewModel({
  context,
  standData,
  isStand = false,
  aiParseEnabled = true,
  explicitUsedRunsCount,
  onStandQuestionStatus,
  onStandQuestionUpdated,
  onStandDigest,
}: FollowupViewProps) {
  const dispatch = useFollowupDispatch();
  const services = context?.services;
  const sandbox = Boolean(context?.sandbox);
  const live = Boolean(services) || isStand;
  const allowPlanManage = canManagePlan(context);
  const allowAgenda = canAddToAgenda(context);
  const allowQuestionEdit = canEditQuestions(context);

  const serverBilling = context?.embedded && context?.billing ? context.billing : null;
  const plan = useFollowupSelector(selectPlanId);
  const meetingSelection = useFollowupSelector(selectMeetingSelectionValue);
  const monetizationEnabled = useFollowupSelector(selectMonetizationEnabled);
  const busyQuestionId = useFollowupSelector(selectBusyQuestionId);
  const storageWarning = useFollowupSelector(selectError);
  const storeAccess = useFollowupSelector((state) => selectEntitlements(state, isStand));
  const access = resolveAccessSummary(serverBilling, storeAccess);
  const hasUsage =
    explicitUsedRunsCount !== undefined
    && Number.isSafeInteger(explicitUsedRunsCount)
    && explicitUsedRunsCount >= 0;

  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'mine' | string>('all');
  const [horizon, setHorizon] = useState<FollowupHorizon>('7d');
  const [answeringQuestionId, setAnsweringQuestionId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const focusedQuestionId = readQuestionIdParam(context?.route);
  const focusedQuestionRef = useRef<HTMLLIElement>(null);

  const clearAnswerDraft = useCallback(() => {
    setAnsweringQuestionId(null);
    setAnswerDraft('');
  }, []);

  const data = useFollowupData({
    context, standData, isStand, canEditQuestions: allowQuestionEdit, busyQuestionId,
    onStandQuestionStatus, onStandQuestionUpdated, onQuestionSaved: clearAnswerDraft,
  });

  const rawAsOfDate = context?.asOfDate ?? (standData ? standData.asOfDate : live ? todayIsoDate() : demoAsOfDate);
  const asOfDate = isIsoDate(rawAsOfDate) ? rawAsOfDate : todayIsoDate();
  const timeZone = standData?.timeZone ?? demoTimeZone;
  const meetingTitles = useMemo(() => new Map(data.meetings.map((m) => [m.id, m.title])), [data.meetings]);
  const { effectiveSelection, meetingId } = resolveEffectiveScope(data.meetings, meetingSelection, access.teamOverview);

  const authUser = context?.auth?.user;
  const currentUserId = typeof authUser?.id === 'string' ? authUser.id : undefined;
  const currentUserName = (typeof authUser?.name === 'string' ? authUser.name : context?.actor) || undefined;
  const assigneeChoices = useMemo(() => collectAssignees(data.tasks), [data.tasks]);
  const scopedTasks = useMemo(
    () => filterTasksForScope(data.tasks, meetingId, assigneeFilter, currentUserId, currentUserName),
    [assigneeFilter, currentUserId, currentUserName, data.tasks, meetingId],
  );
  const scopedQuestions = useMemo(() => selectMeetingItems(data.questions, meetingId), [data.questions, meetingId]);
  const followupSummary = useMemo(
    () => getFollowup(scopedTasks, scopedQuestions, asOfDate, horizon),
    [scopedTasks, scopedQuestions, asOfDate, horizon],
  );
  const closedQuestions = useMemo(() => scopedQuestions.filter((q) => q.status === 'closed'), [scopedQuestions]);
  const questionsById = useMemo(() => new Map(data.questions.map((q) => [q.id, q])), [data.questions]);

  const digest = useFollowupDigest({
    context, live, sandbox, aiParseEnabled, effectiveSelection,
    scopeTitle: getScopeTitle(meetingId, meetingTitles), asOfDate, horizon, followupSummary, onStandDigest,
  });

  useEffect(() => {
    if (!focusedQuestionId || data.loading) return;
    focusedQuestionRef.current?.scrollIntoView?.({
      block: 'center',
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [focusedQuestionId, data.loading, followupSummary.openQuestions.length]);

  const effectivePlan: DemoPlan = serverBilling ? serverBilling.plan : !monetizationEnabled || isStand ? 'team' : plan;

  return {
    services, plan, monetizationEnabled, busyQuestionId, storageWarning, serverBilling, access, hasUsage,
    allowPlanManage, allowAgenda, assigneeFilter, setAssigneeFilter, horizon, setHorizon,
    answeringQuestionId, setAnsweringQuestionId, answerDraft, setAnswerDraft, clearAnswerDraft,
    focusedQuestionId, focusedQuestionRef, data, digest, asOfDate, meetingTitles, effectiveSelection, meetingId,
    assigneeChoices, hasCurrentUser: Boolean(currentUserId || currentUserName),
    followupSummary, closedQuestions, questionsById,
    badge: getBadgeMeta(context, live, sandbox),
    footerText: getFooterText(live, sandbox, timeZone),
    horizonKpiLabel: getHorizonKpiLabel(horizon),
    showPlanChooser: !serverBilling && monetizationEnabled && !isStand && allowPlanManage,
    showDemoTariffCard: !serverBilling && monetizationEnabled,
    effectivePlan,
    onPlanChange: (id: DemoPlan) => dispatch(setPlanId(id)),
    onScopeChange: (value: string) => dispatch(selectMeetingScope(value)),
  };
}
