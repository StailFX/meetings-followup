import { getFollowup } from '../src/followup';
import type { Task } from '../src/followup';
import data from '../fixtures/team_board_sample.json';

const ids = (items: { id: string }[]) => items.map((item) => item.id);
const task = (dueDate: string, patch: Partial<Task> = {}): Task => ({
  id: 'test', meetingId: 'm1', title: 'Поручение', assignee: 'Анна',
  dueDate, status: 'todo', assignmentState: 'accepted', ...patch,
});

test('общий пример: одна просрочка, два ближайших поручения и один вопрос', () => {
  const result = getFollowup(data.tasks, data.questions, data.asOfDate);
  expect(ids(result.overdue)).toEqual(['t2']);
  expect(ids(result.upcoming)).toEqual(['t1', 't3']);
  expect(ids(result.openQuestions)).toEqual(['q1']);
});

test.each([
  ['2026-12-10', 1, 0], ['2026-12-11', 0, 1],
  ['2026-12-17', 0, 1], ['2026-12-18', 0, 0],
])('граница срока %s: просрочено %i, ближайших %i', (due, overdue, upcoming) => {
  const result = getFollowup([task(due)], [], '2026-12-11');
  expect(result.overdue).toHaveLength(overdue);
  expect(result.upcoming).toHaveLength(upcoming);
});

test.each(['2026-12-10', '2026-12-11'])('выполненное поручение со сроком %s исключено', (due) => {
  const result = getFollowup([task(due, { status: 'done' })], [], '2026-12-11');
  expect(result.overdue).toEqual([]);
  expect(result.upcoming).toEqual([]);
});

test.each(['pending', 'rejected'])('назначение %s не попадает в сводку', (assignmentState) => {
  const result = getFollowup([
    task('2026-12-10', { assignmentState }),
    task('2026-12-11', { id: 'second', assignmentState }),
  ], [], '2026-12-11');
  expect(result.overdue).toEqual([]);
  expect(result.upcoming).toEqual([]);
});

test.each([
  ['2026-12-30', '2027-01-05', '2027-01-06'],
  ['2028-02-26', '2028-03-03', '2028-03-04'],
])('семь календарных дней от %s через границу месяца', (today, inside, outside) => {
  const result = getFollowup([task(inside, { id: 'in' }), task(outside, { id: 'out' })], [], today);
  expect(ids(result.upcoming)).toEqual(['in']);
});

test('закрытие сметы убирает только её из ближайших сроков', () => {
  const tasks = data.tasks.map((item) => item.id === 't1' ? { ...item, status: 'done' } : item);
  const result = getFollowup(tasks, data.questions, data.asOfDate);
  expect(ids(result.upcoming)).toEqual(['t3']);
  expect(ids(result.overdue)).toEqual(['t2']);
  expect(ids(result.openQuestions)).toEqual(['q1']);
});

test('пустые входные данные дают пустые списки', () => {
  expect(getFollowup([], [], '2026-12-11')).toEqual({ overdue: [], upcoming: [], openQuestions: [] });
});

test('поручение без календарного срока не считается просроченным', () => {
  const emptyDateTask = {
    id: 'no-date', meetingId: 'm', title: 'Без срока', assignee: '',
    dueDate: '', status: 'todo', assignmentState: 'accepted',
  };
  const summary = getFollowup([emptyDateTask], [], '2026-12-11');
  expect(summary.overdue).toEqual([]);
  expect(summary.upcoming).toEqual([]);
});

test('поручения без срока (null, пустая строка или невалидная дата) не попадают в просроченные', () => {
  const result = getFollowup([
    task('', { id: 'empty-date' }),
    task('2026-12-10', { id: 'null-date', dueDate: null }),
    task('не дата', { id: 'bad-date' }),
  ], [], '2026-12-11');
  expect(result.overdue).toEqual([]);
  expect(result.upcoming).toEqual([]);
});
