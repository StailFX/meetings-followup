import { createSelector } from '@reduxjs/toolkit';
import { getDemoEntitlements, type DemoPlan } from '../model/demoPlan';
import type { FollowupState } from './followupSlice';

type FollowupRootSlice = {
  followup: FollowupState;
};

export const selectPlanId = (state: FollowupRootSlice) => state.followup.planId;
export const selectScope = (state: FollowupRootSlice) => state.followup.scope;
export const selectSelectedMeetingId = (state: FollowupRootSlice) =>
  state.followup.selectedMeetingId;
export const selectSimulateExhausted = (state: FollowupRootSlice) =>
  state.followup.simulateExhausted;
export const selectUsedRunsCount = (state: FollowupRootSlice) => state.followup.usedRunsCount;
export const selectMonetizationEnabled = (state: FollowupRootSlice) =>
  state.followup.monetizationEnabled;
export const selectBusyQuestionId = (state: FollowupRootSlice) => state.followup.busyQuestionId;
export const selectError = (state: FollowupRootSlice) => state.followup.error;

export const selectMeetingSelectionValue = (state: FollowupRootSlice): string =>
  state.followup.scope === 'team' || state.followup.selectedMeetingId === null
    ? 'all'
    : state.followup.selectedMeetingId;

export const selectEntitlements = createSelector(
  [
    selectPlanId,
    selectSimulateExhausted,
    selectUsedRunsCount,
    selectMonetizationEnabled,
    (_state: FollowupRootSlice, isStand = false) => isStand,
  ],
  (planId, simulateExhausted, usedRunsCount, monetizationEnabled, isStand) => {
    const effectivePlan: DemoPlan = !monetizationEnabled || isStand ? 'team' : planId;
    return getDemoEntitlements(effectivePlan, simulateExhausted, usedRunsCount);
  },
);
