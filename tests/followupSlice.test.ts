import {
  clearError,
  createFollowupStore,
  initialFollowupState,
  selectBusyQuestionId,
  selectEntitlements,
  selectError,
  selectFollowupState,
  selectMeetingScope,
  selectMeetingSelectionValue,
  selectMonetizationEnabled,
  selectPlanId,
  selectScope,
  selectSelectedMeetingId,
  selectSimulateExhausted,
  selectUsedRunsCount,
  setBusyQuestionId,
  setError,
  setMonetizationEnabled,
  setPlanId,
  setScope,
  setSelectedMeetingId,
  setSimulateExhausted,
  setUsedRunsCount,
} from '../src/store';

describe('followupSlice', () => {
  test('инициализируется с ожидаемыми значениями по умолчанию', () => {
    const store = createFollowupStore();
    const state = store.getState();

    expect(selectFollowupState(state)).toEqual(initialFollowupState);
    expect(selectPlanId(state)).toBe('team');
    expect(selectScope(state)).toBe('team');
    expect(selectSelectedMeetingId(state)).toBeNull();
    expect(selectMeetingSelectionValue(state)).toBe('all');
    expect(selectSimulateExhausted(state)).toBe(false);
    expect(selectUsedRunsCount(state)).toBe(0);
    expect(selectMonetizationEnabled(state)).toBe(true);
    expect(selectBusyQuestionId(state)).toBeNull();
    expect(selectError(state)).toBe('');
  });

  test('переключает тариф, область сводки, busyQuestionId и ошибки', () => {
    const store = createFollowupStore();

    store.dispatch(setPlanId('free'));
    expect(selectPlanId(store.getState())).toBe('free');
    expect(selectScope(store.getState())).toBe('meeting');

    store.dispatch(selectMeetingScope('m2'));
    expect(selectSelectedMeetingId(store.getState())).toBe('m2');
    expect(selectMeetingSelectionValue(store.getState())).toBe('m2');

    store.dispatch(setPlanId('team'));
    store.dispatch(selectMeetingScope('all'));
    expect(selectScope(store.getState())).toBe('team');
    expect(selectSelectedMeetingId(store.getState())).toBeNull();
    expect(selectMeetingSelectionValue(store.getState())).toBe('all');

    store.dispatch(setSelectedMeetingId('m3'));
    expect(selectScope(store.getState())).toBe('meeting');
    store.dispatch(setScope('team'));
    expect(selectSelectedMeetingId(store.getState())).toBeNull();

    store.dispatch(setBusyQuestionId('q1'));
    expect(selectBusyQuestionId(store.getState())).toBe('q1');
    store.dispatch(setError('Сбой сети'));
    expect(selectError(store.getState())).toBe('Сбой сети');
    store.dispatch(clearError());
    expect(selectError(store.getState())).toBe('');
  });

  test('нормализует usedRunsCount и рассчитывает квоту с учётом тарифа, флага и simulateExhausted', () => {
    const store = createFollowupStore();

    store.dispatch(setUsedRunsCount(-5));
    expect(selectUsedRunsCount(store.getState())).toBe(0);

    store.dispatch(setUsedRunsCount(3.9));
    expect(selectUsedRunsCount(store.getState())).toBe(3);

    const teamFirst = selectEntitlements(store.getState());
    const teamSecond = selectEntitlements(store.getState());
    expect(teamFirst).toBe(teamSecond);
    expect(teamFirst).toEqual({ limit: 30, used: 3, remaining: 27, teamOverview: true });

    store.dispatch(setPlanId('free'));
    expect(selectEntitlements(store.getState())).toEqual({
      limit: 3,
      used: 3,
      remaining: 0,
      teamOverview: false,
    });

    // В режиме stand или при выключенной монетизации действует полный обзор Team
    expect(selectEntitlements(store.getState(), true)).toEqual({
      limit: 30,
      used: 3,
      remaining: 27,
      teamOverview: true,
    });

    store.dispatch(setMonetizationEnabled(false));
    expect(selectEntitlements(store.getState())).toEqual({
      limit: 30,
      used: 3,
      remaining: 27,
      teamOverview: true,
    });

    store.dispatch(setMonetizationEnabled(true));
    store.dispatch(setPlanId('team'));
    store.dispatch(setSimulateExhausted(true));
    expect(selectEntitlements(store.getState())).toEqual({
      limit: 30,
      used: 30,
      remaining: 0,
      teamOverview: true,
    });
  });
});
