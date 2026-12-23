import {
  getDemoEntitlements as modelGetDemoEntitlements,
  selectMeetingItems as modelSelectMeetingItems,
} from './model/demoPlan';

export type { DemoPlan } from './model/demoPlan';

export const getDemoEntitlements = modelGetDemoEntitlements;
export const selectMeetingItems = modelSelectMeetingItems;
