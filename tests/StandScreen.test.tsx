import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screen from '../src/Screen';
import { calendarDate } from '../src/standData';

const task = { id: 't', meetingId: 'meeting-1', runId: 'run-1', segmentId: 's2',
  title: 'Поручение со стенда', assignee: 'Олег', dueDate: calendarDate(new Date()),
  status: 'todo', assignmentState: 'pending' };
const question = { id: 'q', meetingId: 'meeting-2', runId: 'run-2', segmentId: 's3',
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
  render(<Screen mode="stand" />);
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();
  const unconfirmed = screen.getByRole('region', { name: 'Без подтверждения' });
  expect(within(unconfirmed).getByText('Поручение со стенда')).toBeVisible();
  expect(within(unconfirmed).getByRole('link', { name: 'К задаче' })).toHaveAttribute('href', '/board/tasks/t');
  expect(within(unconfirmed).getByRole('link', { name: 'К исходной реплике' })).toHaveAttribute('href', '/?runId=run-1&segmentId=s2');
  expect(within(screen.getByRole('region', { name: 'Просрочено' })).queryByText('Поручение со стенда')).not.toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Ближайшие сроки' })).queryByText('Поручение со стенда')).not.toBeInTheDocument();
  expect(Array.from(screen.getByLabelText('Показатели сводки').querySelectorAll('strong'), (node) => node.textContent)).toEqual(['0', '0', '1']);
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
  render(<Screen mode="stand" />);
  await screen.findByRole('button', { name: 'Обновить сводку' });
  api.setQuestions([question]);
  api.setTasks([{ ...task, assignmentState: 'accepted' }]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();
  expect(screen.queryByRole('region', { name: 'Без подтверждения' })).not.toBeInTheDocument();
  expect(within(screen.getByRole('region', { name: 'Ближайшие сроки' })).getByText('Поручение со стенда')).toBeVisible();
  expect(screen.getAllByText('Поручение со стенда')).toHaveLength(1);
  api.setTasks([{ ...task, assignmentState: 'accepted', status: 'done' }]);
  await user.click(screen.getByRole('button', { name: 'Обновить сводку' }));
  await screen.findByRole('button', { name: 'Обновить сводку' });
  expect(screen.queryByText('Поручение со стенда')).not.toBeInTheDocument();
  expect(api.fetcher.mock.calls.filter(([path]) => path === '/api/session')).toHaveLength(1);
});

test('обновление сохраняет выбранную встречу и показывает свежие данные', async () => {
  const api = installApi();
  const user = userEvent.setup();
  render(<Screen mode="stand" />);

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
  render(<Screen mode="stand" />);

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
  render(<Screen mode="stand" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Нет соединения');
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Повторить загрузку' }));
  expect(await screen.findByText('Вопрос со стенда')).toBeVisible();
});

test('пустые списки дают нулевую сводку и только общий фильтр', async () => {
  const api = installApi(); api.setTasks([]); api.setQuestions([]);
  render(<Screen mode="stand" />);
  await screen.findByRole('button', { name: 'Обновить сводку' });
  await userEvent.setup().click(screen.getByRole('combobox'));
  expect(screen.getAllByRole('option')).toHaveLength(1);
  expect(screen.getByText('Открытых вопросов в выбранной области нет.')).toBeVisible();
  expect(screen.getAllByText('0')).toHaveLength(3);
});

test('деморежим не вызывает API', async () => {
  const api = installApi();
  render(<Screen />);
  await waitFor(() => expect(screen.getByText('Отправить смету')).toBeVisible());
  expect(api.fetcher).not.toHaveBeenCalled();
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

  render(<Screen mode="stand" />);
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
  expect(fetcher.mock.calls.map(([url]) => url)).toEqual(['/api/tasks', '/api/questions', '/api/runs']);
});

test('автономный экран при 401 скрывает скелетон подзаголовка, показывает кнопку входа и фирменный знак', async () => {
  const fetcher = jest.fn(async (_url: RequestInfo | URL) => ({ ok: false, status: 401 } as Response));
  globalThis.fetch = fetcher;
  const { container } = render(<Screen mode="stand" context={{ auth: { role: 'owner' } }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Сессия истекла');
  expect(screen.getByRole('link', { name: 'Войти' })).toHaveAttribute('href', '/login');
  expect(screen.getByRole('button', { name: 'Повторить загрузку' })).toBeVisible();
  expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  expect(container.querySelector('header svg, nav svg')).not.toBeNull();
  expect(screen.queryByText('R')).toBeNull();
});
