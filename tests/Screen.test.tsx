import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screen from '../src/Screen';

const storageKey = 'replica:demo:demo:followup:questions:v1';
const question = 'Какой язык нужен для второй версии?';
function counters() {
  return Array.from(screen.getByLabelText('Показатели сводки').querySelectorAll('strong'), (node) => node.textContent);
}

test('Team показывает общий обзор и остаток 30 разборов', () => {
  render(<Screen usedRunsCount={0} />);
  expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
  expect(counters()).toEqual(['1', '2', '1']);
  expect(screen.getByText('Отправить смету')).toBeVisible();
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('30 из 30');
});

test('Free исключает общий обзор и показывает только выбранную встречу', async () => {
  const user = userEvent.setup();
  render(<Screen usedRunsCount={0} />);
  await user.click(await screen.findByRole('button', { name: 'Free' }));
  expect(screen.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('heading', { name: 'Сводка встречи' })).toBeVisible();
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  expect(screen.queryByRole('option', { name: 'Все встречи команды' })).not.toBeInTheDocument();
  expect(counters()).toEqual(['0', '1', '1']);
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('3 из 3');
  await user.click(screen.getByRole('option', { name: 'Договор' }));
  expect(counters()).toEqual(['1', '0', '0']);
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  expect(screen.getByText('Проверить договор')).toBeVisible();
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Запуск' }));
  expect(counters()).toEqual(['0', '1', '0']);
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  await user.click(await screen.findByRole('button', { name: 'Team' }));
  expect(screen.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Все встречи команды' }));
  expect(counters()).toEqual(['1', '2', '1']);
});

test('при нулевом лимите можно читать данные и закрывать/открывать вопрос', async () => {
  const user = userEvent.setup();
  render(<Screen usedRunsCount={3} />);
  await user.click(await screen.findByRole('button', { name: 'Free' }));
  expect(screen.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('0 из 3');
  expect(screen.getByText('Отправить смету')).toBeVisible();
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  expect(counters()).toEqual(['0', '1', '0']);
  await user.click(screen.getByText('Закрытые вопросы (1)'));
  await user.click(screen.getByRole('button', { name: `Открыть снова вопрос: ${question}` }));
  expect(counters()).toEqual(['0', '1', '1']);
});

test('статус вопроса восстанавливается после повторного запуска экрана', async () => {
  const user = userEvent.setup();
  const first = render(<Screen />);
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  first.unmount();
  render(<Screen />);
  expect(counters()).toEqual(['1', '2', '0']);
  await user.click(screen.getByText('Закрытые вопросы (2)'));
  await user.click(screen.getByRole('button', { name: `Открыть снова вопрос: ${question}` }));
  expect(JSON.parse(localStorage.getItem(storageKey)!)).toMatchObject({ q1: 'open', q2: 'closed' });
});

test('смена области не удаляет статусы вопросов других встреч', async () => {
  const user = userEvent.setup();
  render(<Screen />);
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Договор' }));
  expect(counters()).toEqual(['1', '0', '0']);
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Смета' }));
  expect(counters()).toEqual(['0', '1', '0']);
  expect(screen.getByText('Закрытые вопросы (1)')).toBeVisible();
});

test('повреждённое сохранение заменяется исходными демонстрационными данными', () => {
  localStorage.setItem(storageKey, 'invalid JSON');
  render(<Screen />);
  expect(counters()).toEqual(['1', '2', '1']);
});

test('запрет сохранения показывает предупреждение, но кнопки продолжают работать', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable'); });
  const user = userEvent.setup();
  render(<Screen />);
  expect(screen.getByRole('alert')).toHaveTextContent('Не удалось сохранить');
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  expect(counters()).toEqual(['1', '2', '0']);
});

test('в живом режиме с пустыми встречами Free не падает, а ссылки ведут в источник и на доску', async () => {
  const user = userEvent.setup();
  const navigate = jest.fn();
  const emptyServices = {
    listMeetings: jest.fn().mockResolvedValue([]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };
  const { unmount } = render(<Screen context={{ basePath: '/', navigate, services: emptyServices, asOfDate: '2026-12-11' }} />);
  expect(await screen.findAllByText('Поручений на эти даты нет.')).toHaveLength(2);
  await user.click(await screen.findByRole('button', { name: 'Free' }));
  expect(screen.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
  expect(counters()).toEqual(['0', '0', '0']);
  unmount();

  const liveServices = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([
      {
        id: 't1',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Смета',
        assignee: 'Анна',
        dueDate: '2026-12-10',
        status: 'todo',
        assignmentState: 'accepted',
        source: { meetingId: 'm1', segmentId: 's1' },
      },
    ]),
    listQuestions: jest.fn().mockResolvedValue([
      {
        id: 'q1',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        text: 'Язык релиза?',
        status: 'open',
        revision: 1,
        source: { meetingId: 'm1', segmentId: 's2' },
      },
    ]),
    setQuestionStatus: jest.fn().mockResolvedValue({
      id: 'q1',
      meetingId: 'm1',
      meetingTitle: 'Планёрка',
      text: 'Язык релиза?',
      status: 'closed',
      revision: 2,
      source: { meetingId: 'm1', segmentId: 's2' },
    }),
  };
  render(<Screen context={{ basePath: '/', navigate, services: liveServices, asOfDate: '2026-12-11', embedded: true }} />);
  expect(await screen.findByText('Смета')).toBeVisible();
  const sourceLinks = screen.getAllByRole('link', { name: 'К цитате ↗' });
  await user.click(sourceLinks[0]);
  expect(navigate).toHaveBeenCalledWith('/sources/m1/segments/s1');
  await user.click(screen.getByRole('link', { name: 'Карточка на доске' }));
  expect(navigate).toHaveBeenCalledWith('/board/tasks/t1');
  await user.click(screen.getByRole('button', { name: 'Закрыть вопрос: Язык релиза?' }));
  expect(liveServices.setQuestionStatus).toHaveBeenCalledWith(expect.objectContaining({
    questionId: 'q1',
    expectedRevision: 1,
    status: 'closed',
  }));
});

test('режим песочницы показывает бейдж «Песочница» и футер песочницы вместо «Команда»', async () => {
  const sandboxServices = {
    listMeetings: jest.fn().mockResolvedValue([]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };
  const { unmount } = render(
    <Screen context={{ basePath: '/', services: sandboxServices, sandbox: true, embedded: true }} />,
  );
  expect(await screen.findByText('Песочница')).toBeVisible();
  expect(screen.queryByText('Команда')).not.toBeInTheDocument();
  expect(screen.queryByText('Живые данные')).not.toBeInTheDocument();
  expect(screen.getByText(/Локальная песочница/)).toBeVisible();
  expect(screen.queryByRole('main')).not.toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: 'Навигация Реплики' })).not.toBeInTheDocument();
  unmount();

  render(<Screen context={{ basePath: '/', services: sandboxServices }} />);
  expect(await screen.findByText('Команда')).toBeVisible();
  expect(screen.queryByText(/Общее пространство команды/)).not.toBeInTheDocument();
  expect(await screen.findByText(/не оформляет подписку/)).toBeVisible();
  expect(screen.queryByText(/Пилотный режим/)).not.toBeInTheDocument();
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  expect(document.querySelectorAll('main')).toHaveLength(1);
  expect(screen.getByRole('navigation', { name: 'Навигация Реплики' })).toBeVisible();
});

test('во время загрузки отображается доступный скелетон со статусом «Загружаем сводку…»', () => {
  const pendingServices = {
    listMeetings: jest.fn(() => new Promise<never>(() => {})),
    listTasks: jest.fn(() => new Promise<never>(() => {})),
    listQuestions: jest.fn(() => new Promise<never>(() => {})),
    setQuestionStatus: jest.fn(),
  };
  render(<Screen context={{ basePath: '/', services: pendingServices }} />);
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('Загружаем сводку…');
  expect(status).toHaveAttribute('aria-busy', 'true');
});

test('entry.tsx поддерживает и RemoteSlot v1 mount(element, context), и BroJS fire.app mount(Component, element)', async () => {
  const entry = await import('../src/entry');
  expect(entry.contractVersion).toBe(1);
  expect(typeof entry.default.default).toBe('function');

  const container = document.createElement('div');
  document.body.appendChild(container);

  let handle!: { unmount: () => void };
  act(() => {
    handle = entry.mount(container, { basePath: '/', mode: 'demo' });
  });
  expect(typeof handle?.unmount).toBe('function');
  act(() => {
    handle.unmount();
  });

  const Dummy = () => <div data-testid="brojs-root">standalone</div>;
  act(() => {
    entry.mount(Dummy, container);
  });
  expect(await screen.findByTestId('brojs-root')).toBeVisible();
  act(() => {
    entry.unmount();
  });
  container.remove();
});

test('переносит выбранный вопрос в новую повестку', async () => {
  const navigate = jest.fn();
  render(<Screen context={{ navigate }} />);
  await userEvent.setup().click(screen.getByRole('link', { name: 'В повестку' }));
  expect(navigate).toHaveBeenCalledWith('/agendas/new?questionId=q1');
});

test.each(['owner', 'lead', 'member', 'viewer'] as const)('права роли %s в сводке', (role) => {
  render(<Screen context={{ auth: { role }, navigate: jest.fn() }} />);
  const editable = role === 'owner' || role === 'lead';
  expect(screen.queryAllByRole('button', { name: /Закрыть вопрос/ })).toHaveLength(editable ? 1 : 0);
  expect(screen.queryAllByRole('link', { name: 'В повестку' })).toHaveLength(editable ? 1 : 0);
  expect(screen.queryAllByRole('group', { name: 'Тариф' })).toHaveLength(role === 'owner' ? 1 : 0);
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  expect(screen.getByRole('combobox', { name: 'Область сводки' })).toBeVisible();
});

test('401 от сервиса встреч передаётся хосту даже при успешной загрузке вопросов', async () => {
  const onUnauthorized = jest.fn();
  const services = {
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([]),
    listMeetings: jest.fn().mockRejectedValue({ status: 401 }),
    setQuestionStatus: jest.fn(),
  };
  render(<Screen context={{ services, onUnauthorized, auth: { role: 'viewer' } }} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
});

test('показатели ведут к разделам, недельный фильтр меняет только ближайшие сроки', async () => {
  const user = userEvent.setup();
  render(<Screen />);
  for (const [label, heading] of [
    [/Просрочено/, 'Просрочено'],
    [/Открытые вопросы/, 'Вопросы встреч'],
    [/Ближайшие 7\u00a0дней/, 'Ближайшие сроки'],
  ] as const) {
    const button = screen.getByRole('button', { name: label });
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    await user.click(button);
    expect(screen.getByRole('region', { name: heading })).toHaveFocus();
  }
  expect(screen.getAllByRole('button', { name: /декабря 2026/ })).toHaveLength(7);
  const day = screen.getByRole('button', { name: /17 декабря 2026/ });
  await user.click(day);
  expect(day).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  expect(screen.getByText('Проверить договор')).toBeVisible();
  expect(counters()).toEqual(['1', '2', '1']);
  await user.click(screen.getByRole('button', { name: 'Все дни' }));
  expect(screen.getByText('Отправить смету')).toBeVisible();
  await user.click(day);
  await user.click(screen.getByRole('button', { name: 'Free' }));
  expect(screen.getByRole('button', { name: 'Все дни' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('Отправить смету')).toBeVisible();
});

test('неделя учитывает календарную дату команды на границе года', () => {
  render(<Screen context={{ basePath: '/', asOfDate: '2026-12-29' }} />);
  expect(screen.getByRole('button', { name: /29 декабря 2026/ })).toBeVisible();
  expect(screen.getByRole('button', { name: /4 января 2027/ })).toBeVisible();
  expect(screen.queryByRole('button', { name: /5 января 2027/ })).not.toBeInTheDocument();
});
