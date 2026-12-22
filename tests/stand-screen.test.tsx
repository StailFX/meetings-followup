import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Question, Task } from '../src/followup';
import Screen from '../src/Screen';
import { expectSummaryCounts } from './summary-counts';

const FIXED_AS_OF_DATE = '2026-12-14';
const task: Task = { id: 't', meetingId: 'meeting-1', runId: 'run-1', segmentId: 's2',
  title: 'Поручение со стенда', assignee: 'Олег', dueDate: FIXED_AS_OF_DATE,
  status: 'todo', assignmentState: 'pending' };
const question: Question = { id: 'q', meetingId: 'meeting-2', runId: 'run-2', segmentId: 's3',
  text: 'Вопрос со стенда', status: 'open' };
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
function installApi() {
  let tasks = [task];
  let questions = [question];
  const fetcher = jest.fn(async (path: RequestInfo | URL) => ({ ok: true, status: 200,
    json: async () => path === '/api/session' ? { ok: true } : path === '/api/tasks' ? { tasks } : { questions },
  } as Response));
  globalThis.fetch = fetcher;
  return { fetcher, setTasks: (value: typeof tasks) => { tasks = value; },
    setQuestions: (value: typeof questions) => { questions = value; } };
}

test('серверный вопрос и ссылка; pending в отдельной группе и не в принятых счётчиках; встречи из обоих списков; нет записи в localStorage', async () => {
  installApi();
  localStorage.setItem('replica:demo:demo:followup:questions:v1', JSON.stringify({ q: 'closed' }));
  const setItem = jest.spyOn(Storage.prototype, 'setItem');
  const user = userEvent.setup();
  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();
  const unconfirmed = screen.getByRole('region', { name: 'Без подтверждения' });
  expect(within(unconfirmed).getByText('Поручение со стенда')).toBeVisible();
  expect(within(unconfirmed).getByRole('link', { name: 'К задаче' })).toHaveAttribute('href', '/board/tasks/t');
  expect(within(unconfirmed).getByRole('link', { name: 'К исходной реплике' })).toHaveAttribute('href', '/?runId=run-1&segmentId=s2');
  expect(within(screen.getByRole('region', { name: 'Просрочено' })).queryByText('Поручение со стенда')).not.toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Ближайшие сроки' })).queryByText('Поручение со стенда')).not.toBeInTheDocument();
  expectSummaryCounts(0, 0, 1);
  const questionsRegion = screen.getByRole('region', { name: 'Вопросы встреч' });
  expect(within(questionsRegion).getByRole('link', { name: 'К исходной реплике' })).toHaveAttribute('href', '/?runId=run-2&segmentId=s3');
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  expect(screen.getByRole('option', { name: 'meeting-1' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'meeting-2' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Закрыть/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('group', { name: 'Предпросмотр тарифа' })).not.toBeInTheDocument();
  expect(screen.queryByText('Тариф')).not.toBeInTheDocument();
  expect(screen.queryByText(/Данные стенда/)).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(setItem).not.toHaveBeenCalled();
  await user.click(screen.getByRole('option', { name: 'meeting-1' }));
  expect(screen.queryByText('Вопрос со стенда')).not.toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Без подтверждения' })).getByText('Поручение со стенда')).toBeVisible();
});

test('обновление: новый вопрос, принятие поручения, done; сессия вызывается один раз', async () => {
  const api = installApi();
  api.setQuestions([]);
  const user = userEvent.setup();
  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);
  await screen.findByRole('button', { name: 'Обновить сводку' });
  api.setQuestions([question]);
  api.setTasks([{ ...task, assignmentState: 'accepted' }]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();
  expect(screen.queryByRole('region', { name: 'Без подтверждения' })).not.toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Ближайшие сроки' })).getByText('Поручение со стенда')).toBeVisible();
  api.setTasks([{ ...task, assignmentState: 'accepted', status: 'done' }]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));
  await screen.findByRole('button', { name: 'Обновить сводку' });
  expect(screen.queryByText('Поручение со стенда')).not.toBeInTheDocument();
  expect(api.fetcher.mock.calls.filter(([path]) => path === '/api/session')).toHaveLength(1);
});

test('обновление сохраняет выбранную встречу и показывает свежие данные', async () => {
  const api = installApi();
  const user = userEvent.setup();
  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);

  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'meeting-1' }));
  api.setTasks([{ ...task, assignmentState: 'accepted' }]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));

  expect(await screen.findByRole('combobox', { name: 'Область сводки' })).toHaveTextContent('meeting-1');
  expect(screen.getByText('Поручение со стенда')).toBeVisible();
  expect(screen.queryByText('Вопрос со стенда')).not.toBeInTheDocument();
});

test('обновление очищает выбор, если встреча исчезла, и не восстанавливает его автоматически', async () => {
  const api = installApi();
  const user = userEvent.setup();
  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);

  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'meeting-1' }));
  api.setTasks([]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));

  expect(await screen.findByRole('combobox', { name: 'Область сводки' })).toHaveTextContent('Все встречи команды');
  expect(screen.getByText('Вопрос со стенда')).toBeVisible();

  api.setTasks([task]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));

  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await screen.findByRole('option', { name: 'meeting-1' });
  expect(screen.getByRole('combobox', { name: 'Область сводки' })).toHaveTextContent('Все встречи команды');
});

test('ошибка загрузки видна; повтор восстанавливает экран без демоданных', async () => {
  const api = installApi();
  api.fetcher.mockRejectedValueOnce(new Error('Нет соединения'));
  const user = userEvent.setup();
  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Нет соединения');
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Повторить загрузку' }));
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();
});

test('пустые списки дают нулевую сводку и только общий фильтр', async () => {
  const api = installApi(); api.setTasks([]); api.setQuestions([]);
  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);
  await screen.findByRole('button', { name: 'Обновить сводку' });
  await userEvent.setup().click(screen.getByRole('combobox'));
  expect(screen.getByRole('option', { name: 'Все встречи команды' })).toBeVisible();
  expect(screen.getByText('Открытых вопросов в выбранной области нет.')).toBeVisible();
  expectSummaryCounts(0, 0, 0);
});

test('ручное обновление стенда сохраняет выбранный горизонт и черновик ответа без перемонтирования', async () => {
  const user = userEvent.setup();
  let tasks = [
    {
      ...task,
      dueDate: '2026-12-24',
      assignmentState: 'accepted' as const,
    },
  ];
  const questions = [{ ...question, revision: 1 }];
  globalThis.fetch = jest.fn(async (path: RequestInfo | URL) => {
    const url = String(path);
    if (url === '/api/session') return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
    if (url === '/api/runs') return { ok: true, status: 200, json: async () => ({ meetings: [] }) } as Response;
    if (url === '/api/tasks') return { ok: true, status: 200, json: async () => ({ tasks }) } as Response;
    return { ok: true, status: 200, json: async () => ({ questions }) } as Response;
  });

  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();

  await user.click(screen.getByRole('button', { name: '14 дней' }));
  expect(screen.getByRole('button', { name: '14 дней' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('Поручение со стенда')).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'С ответом' }));
  await user.type(screen.getByLabelText('Ответ или итог решения'), 'Несохранённый черновик');

  tasks = [{ ...tasks[0], title: 'Обновлённое поручение' }];
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));

  expect(await screen.findByText('Обновлённое поручение')).toBeVisible();
  expect(screen.getByRole('button', { name: '14 дней' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Ответ или итог решения')).toHaveValue('Несохранённый черновик');
});

test('стенд с dueDate: null, /api/runs и revision вопроса позволяет закрыть вопрос через POST', async () => {
  const user = userEvent.setup();
  const fetcher = jest.fn(async (path: RequestInfo | URL, init?: RequestInit) => {
    const url = String(path);
    if (url === '/api/session') return { ok: true, status: 200, json: async () => ({ ok: true, sessionToken: 's-1' }) } as Response;
    if (url === '/api/runs') return { ok: true, status: 200, json: async () => ({ meetings: [{ id: 'm1', title: 'Еженедельная планёрка' }] }) } as Response;
    if (url === '/api/tasks') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          tasks: [{ id: 't-null', meetingId: 'm1', title: 'Задача без срока', assignee: null, dueDate: null, status: 'todo', assignmentState: 'accepted' }],
        }),
      } as Response;
    }
    if (url === '/api/questions') {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          questions: [{ id: 'q-rev', meetingId: 'm1', text: 'Серверный вопрос', status: 'open', revision: 1, source: { meetingId: 'm1', segmentId: 'seg-1' } }],
        }),
      } as Response;
    }
    if (url === '/api/questions/q-rev' && init?.method === 'POST') {
      return {
        ok: true,
        status: 200,
        json: async () => ({ id: 'q-rev', meetingId: 'm1', text: 'Серверный вопрос', status: 'closed', revision: 2, source: { meetingId: 'm1', segmentId: 'seg-1' } }),
      } as Response;
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  globalThis.fetch = fetcher;

  render(<Screen mode="stand" context={{ asOfDate: FIXED_AS_OF_DATE }} />);
  expect(await screen.findByText('Серверный вопрос')).toBeVisible();
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  expect(screen.getByRole('option', { name: 'Еженедельная планёрка' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.getByRole('link', { name: 'К цитате ↗' })).toHaveAttribute('href', '/sources/m1/segments/seg-1');
  await user.click(screen.getByRole('button', { name: 'Закрыть вопрос: Серверный вопрос' }));
  expect(await screen.findByText('Закрытые вопросы (1)')).toBeVisible();
});

test('сессия хоста не заменяется анонимной, параллельные 401 дают один сигнал', async () => {
  const onUnauthorized = jest.fn();
  const fetcher = jest.fn(async (_url: RequestInfo | URL) => ({ ok: false, status: 401 } as Response));
  globalThis.fetch = fetcher;
  render(<Screen mode="stand" context={{ auth: { role: 'lead' }, onUnauthorized }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls.map(([url]) => url).sort()).toEqual(['/api/questions', '/api/runs', '/api/tasks']);
});

test('автономный экран при 401 завершает загрузку и предлагает войти, повторить запрос или вернуться домой', async () => {
  const fetcher = jest.fn(async (_url: RequestInfo | URL) => ({ ok: false, status: 401 } as Response));
  globalThis.fetch = fetcher;
  render(<Screen mode="stand" context={{ auth: { role: 'owner' } }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Сессия истекла');
  expect(screen.getByRole('link', { name: 'Войти' })).toHaveAttribute('href', '/login');
  expect(screen.getByRole('button', { name: 'Повторить загрузку' })).toBeVisible();
  expect(screen.queryByRole('status', { busy: true })).not.toBeInTheDocument();
  const nav = within(screen.getByRole('navigation', { name: 'Навигация Реплики' }));
  expect(nav.getByRole('link', { name: 'Реплика' })).toHaveAttribute('href', '/');
});
