import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { getDemoEntitlements, type DemoPlan } from '../demoPlan';

export type FollowupScope = 'team' | 'meeting';

export type FollowupState = {
  planId: DemoPlan;
  scope: FollowupScope;
  selectedMeetingId: string | null;
  simulateExhausted: boolean;
  usedRunsCount: number;
  monetizationEnabled: boolean;
  busyQuestionId: string | null;
  error: string;
};

export const initialFollowupState: FollowupState = {
  planId: 'team',
  scope: 'team',
  selectedMeetingId: null,
  simulateExhausted: false,
  usedRunsCount: 0,
  monetizationEnabled: true,
  busyQuestionId: null,
  error: '',
};

function normalizeRunsCount(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

const followupSlice = createSlice({
  name: 'followup',
  initialState: initialFollowupState,
  reducers: {
    setPlanId(state, action: PayloadAction<DemoPlan>) {
      state.planId = action.payload;
      if (action.payload === 'free') {
        state.scope = 'meeting';
      }
    },
    setScope(state, action: PayloadAction<FollowupScope>) {
      state.scope = action.payload;
      if (action.payload === 'team') {
        state.selectedMeetingId = null;
      }
    },
    setSelectedMeetingId(state, action: PayloadAction<string | null>) {
      state.selectedMeetingId = action.payload;
      if (action.payload !== null) {
        state.scope = 'meeting';
      }
    },
    selectMeetingScope(state, action: PayloadAction<string>) {
      if (action.payload === 'all') {
        state.scope = 'team';
        state.selectedMeetingId = null;
      } else {
        state.scope = 'meeting';
        state.selectedMeetingId = action.payload || null;
      }
    },
    setSimulateExhausted(state, action: PayloadAction<boolean>) {
      state.simulateExhausted = action.payload;
    },
    setUsedRunsCount(state, action: PayloadAction<number>) {
      state.usedRunsCount = normalizeRunsCount(action.payload);
    },
    setMonetizationEnabled(state, action: PayloadAction<boolean>) {
      state.monetizationEnabled = action.payload;
    },
    setBusyQuestionId(state, action: PayloadAction<string | null>) {
      state.busyQuestionId = action.payload;
    },
    setError(state, action: PayloadAction<string>) {
      state.error = action.payload;
    },
    clearError(state) {
      state.error = '';
    },
  },
});

export const {
  setPlanId,
  setScope,
  setSelectedMeetingId,
  selectMeetingScope,
  setSimulateExhausted,
  setUsedRunsCount,
  setMonetizationEnabled,
  setBusyQuestionId,
  setError,
  clearError,
} = followupSlice.actions;

export const followupReducer = followupSlice.reducer;

type FollowupRootSlice = {
  followup: FollowupState;
};

export const selectFollowupState = (state: FollowupRootSlice) => state.followup;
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
