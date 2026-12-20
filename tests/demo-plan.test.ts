import { getDemoEntitlements, selectMeetingItems } from '../src/demoPlan';
import data from '../fixtures/team_board_sample.json';

test.each([
  ['free' as const, 3, false], ['team' as const, 30, true],
])('%s: лимит %i и доступ к общему обзору', (plan, limit, teamOverview) => {
  expect(getDemoEntitlements(plan, false)).toEqual({ limit, used: 0, remaining: limit, teamOverview });
  expect(getDemoEntitlements(plan, true)).toEqual({ limit, used: limit, remaining: 0, teamOverview });
});

test('выбор встречи фильтрует задачи и вопросы по одному ID', () => {
  expect(selectMeetingItems(data.tasks, 'm2').map((item) => item.id)).toEqual(['t2', 't5']);
  expect(selectMeetingItems(data.questions, 'm2')).toEqual([]);
  expect(selectMeetingItems(data.questions, 'm1').map((item) => item.id)).toEqual(['q1']);
});

test('общая область сохраняет все записи, неизвестная встреча даёт пустой результат', () => {
  expect(selectMeetingItems(data.tasks, null)).toEqual(data.tasks);
  expect(selectMeetingItems(data.tasks, 'missing')).toEqual([]);
});
