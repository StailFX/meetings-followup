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

test.each(['pending', 'rejected'] as const)('назначение %s не попадает в принятые счётчики, но попадает в unconfirmed с важностью', (assignmentState) => {
  const result = getFollowup([
    task('2026-12-10', { id: 'over', assignmentState }),
    task('2026-12-11', { id: 'soon', assignmentState }),
    task('2026-12-25', { id: 'later', assignmentState }),
  ], [], '2026-12-11');
  expect(result.overdue).toEqual([]);
  expect(result.upcoming).toEqual([]);
  expect(result.unconfirmed.map((item) => [item.task.id, item.assignmentState, item.urgency])).toEqual([
    ['over', assignmentState, 'overdue'],
    ['soon', assignmentState, 'soon'],
    ['later', assignmentState, 'normal'],
  ]);
  expect(ids(assignmentState === 'pending' ? result.pending : result.rejected)).toEqual(['over', 'soon', 'later']);
  expect(assignmentState === 'pending' ? result.rejected : result.pending).toEqual([]);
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
  expect(getFollowup([], [], '2026-12-11')).toEqual({
    overdue: [],
    upcoming: [],
    openQuestions: [],
    unconfirmed: [],
    pending: [],
    rejected: [],
  });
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

test('непринятые поручения сортируются по важности и сроку, а выполненные исключаются', () => {
  const result = getFollowup([
    task('', { id: 'p-nodate', assignmentState: 'pending' }),
    task('2026-12-22', { id: 'p-later', assignmentState: 'pending' }),
    task('2026-12-15', { id: 'p-soon', assignmentState: 'pending' }),
    task('2026-12-10', { id: 'p-over', assignmentState: 'pending' }),
    task('2026-12-25', { id: 'r-later', assignmentState: 'rejected' }),
    task('2026-12-12', { id: 'r-soon', assignmentState: 'rejected' }),
    task('2026-12-09', { id: 'r-over', assignmentState: 'rejected' }),
    task('2026-12-08', { id: 'p-done', assignmentState: 'pending', status: 'done' }),
    task('2026-12-08', { id: 'r-done', assignmentState: 'rejected', status: 'done' }),
    task('2026-12-11', { id: 'acc-soon', assignmentState: 'accepted' }),
  ], [], '2026-12-11');

  expect(ids(result.overdue)).toEqual([]);
  expect(ids(result.upcoming)).toEqual(['acc-soon']);
  expect(result.unconfirmed.map((item) => [item.task.id, item.assignmentState, item.urgency])).toEqual([
    ['r-over', 'rejected', 'overdue'],
    ['p-over', 'pending', 'overdue'],
    ['r-soon', 'rejected', 'soon'],
    ['r-later', 'rejected', 'normal'],
    ['p-soon', 'pending', 'soon'],
    ['p-later', 'pending', 'normal'],
    ['p-nodate', 'pending', 'normal'],
  ]);
  expect(ids(result.rejected)).toEqual(['r-over', 'r-soon', 'r-later']);
  expect(ids(result.pending)).toEqual(['p-over', 'p-soon', 'p-later', 'p-nodate']);
});

test('при принятии поручение переходит из unconfirmed в ближайшие сроки ровно один раз', () => {
  const pendingTask = task('2026-12-18', { id: 't-move', assignmentState: 'pending' });
  const before = getFollowup([pendingTask], [], '2026-12-14');
  expect(before.upcoming).toEqual([]);
  expect(before.unconfirmed.map((item) => item.task.id)).toEqual(['t-move']);

  const after = getFollowup([{ ...pendingTask, assignmentState: 'accepted' }], [], '2026-12-14');
  expect(ids(after.upcoming)).toEqual(['t-move']);
  expect(after.unconfirmed).toEqual([]);
  expect(after.pending).toEqual([]);
});
