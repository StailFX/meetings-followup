import { useState } from 'react';
import type { FollowupViewProps } from '../model/contextTypes';
import { isIsoDate, todayIsoDate } from '../model/dates';
import { demoAsOfDate, demoTimeZone } from '../model/demoData';
import { getBadgeMeta, getFooterText, getHorizonKpiLabel, getScopeTitle } from '../model/formatters';
import type { FollowupHorizon } from '../model/types';
import { useFollowupAccess } from './useFollowupAccess';
import { useFollowupData } from './useFollowupData';
import { useFollowupDigest } from './useFollowupDigest';
import { useFocusedQuestionScroll, useQuestionInteraction } from './useQuestionInteraction';
import { useScopedFollowup } from './useScopedFollowup';

export function useFollowupViewModel(props: FollowupViewProps) {
  const {
    context, standData, isStand = false, aiParseEnabled = true, explicitUsedRunsCount,
    onStandQuestionStatus, onStandQuestionUpdated, onStandDigest,
  } = props;
  const services = context?.services;
  const sandbox = Boolean(context?.sandbox);
  const live = Boolean(services) || isStand;
  const accessState = useFollowupAccess(context, isStand, explicitUsedRunsCount);

  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'mine' | string>('all');
  const [horizon, setHorizon] = useState<FollowupHorizon>('7d');

  const rawAsOfDate = context?.asOfDate ?? (standData ? standData.asOfDate : live ? todayIsoDate() : demoAsOfDate);
  const asOfDate = isIsoDate(rawAsOfDate) ? rawAsOfDate : todayIsoDate();
  const timeZone = standData?.timeZone ?? demoTimeZone;

  const questionUi = useQuestionInteraction(context?.route);

  const data = useFollowupData({
    context, standData, isStand,
    canEditQuestions: accessState.allowQuestionEdit,
    busyQuestionId: accessState.busyQuestionId,
    onStandQuestionStatus, onStandQuestionUpdated,
    onQuestionSaved: questionUi.clearAnswerDraft,
  });

  const scoped = useScopedFollowup({
    context, meetings: data.meetings, tasks: data.tasks, questions: data.questions,
    meetingSelection: accessState.meetingSelection,
    teamOverview: accessState.access.teamOverview,
    assigneeFilter, asOfDate, horizon,
  });

  useFocusedQuestionScroll(
    questionUi.focusedQuestionId,
    questionUi.focusedQuestionRef,
    data.loading,
    scoped.followupSummary.openQuestions.length,
  );

  const digest = useFollowupDigest({
    context, live, sandbox, aiParseEnabled, effectiveSelection: scoped.effectiveSelection,
    scopeTitle: getScopeTitle(scoped.meetingId, scoped.meetingTitles),
    asOfDate, horizon, followupSummary: scoped.followupSummary, onStandDigest,
  });

  return {
    services,
    ...accessState,
    assigneeFilter, setAssigneeFilter, horizon, setHorizon,
    ...questionUi, data, digest, asOfDate, ...scoped,
    badge: getBadgeMeta(context, live, sandbox),
    footerText: getFooterText(live, sandbox, timeZone),
    horizonKpiLabel: getHorizonKpiLabel(horizon),
  };
}

export type FollowupViewModel = ReturnType<typeof useFollowupViewModel>;
