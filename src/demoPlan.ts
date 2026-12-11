export type DemoPlan = 'free' | 'team';

export function getDemoEntitlements(plan: DemoPlan, exhausted: boolean) {
  const limit = plan === 'team' ? 30 : 3;
  const used = exhausted ? limit : 0;
  return { limit, used, remaining: limit - used, teamOverview: plan === 'team' };
}

export function selectMeetingItems<T extends { meetingId: string }>(
  items: readonly T[],
  meetingId: string | null,
): T[] {
  return items.filter((item) => meetingId === null || item.meetingId === meetingId);
}
