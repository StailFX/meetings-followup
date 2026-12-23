import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DemoPlan } from '../model/demoPlan';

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
      if (action.payload === 'free') state.scope = 'meeting';
    },
    setScope(state, action: PayloadAction<FollowupScope>) {
      state.scope = action.payload;
      if (action.payload === 'team') state.selectedMeetingId = null;
    },
    setSelectedMeetingId(state, action: PayloadAction<string | null>) {
      state.selectedMeetingId = action.payload;
      if (action.payload !== null) state.scope = 'meeting';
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
