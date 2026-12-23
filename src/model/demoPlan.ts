export type DemoPlan = 'free' | 'team';

export function getDemoEntitlements(
  plan: DemoPlan,
  exhausted: boolean,
  usedRunsCount = 0,
) {
  const limit = plan === 'team' ? 30 : 3;
  const normalizedUsed =
    Number.isFinite(usedRunsCount) && usedRunsCount > 0 ? Math.floor(usedRunsCount) : 0;
  const used = exhausted ? limit : Math.min(limit, normalizedUsed);
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    teamOverview: plan === 'team',
  };
}

export function selectMeetingItems<T extends { meetingId: string }>(
  items: readonly T[],
  meetingId: string | null,
): T[] {
  return items.filter((item) => meetingId === null || item.meetingId === meetingId);
}
