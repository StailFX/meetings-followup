import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Task } from '../src/followup';
import Screen from '../src/Screen';
import { expectSummaryCounts } from './summary-counts';

const storageKey = 'replica:demo:demo:followup:questions:v1';
const question = 'Какой язык нужен для второй версии?';


test('Team показывает общий обзор и остаток 30 разборов', () => {
  render(<Screen usedRunsCount={0} />);
  expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
  expectSummaryCounts(1, 2, 1);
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
  expectSummaryCounts(0, 1, 1);
  expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('3 из 3');
  await user.click(screen.getByRole('option', { name: 'Договор' }));
  expectSummaryCounts(1, 0, 0);
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  expect(screen.getByText('Проверить договор')).toBeVisible();
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Запуск' }));
  expectSummaryCounts(0, 1, 0);
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  await user.click(await screen.findByRole('button', { name: 'Team' }));
  expect(screen.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Все встречи команды' }));
  expectSummaryCounts(1, 2, 1);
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
  expectSummaryCounts(0, 1, 0);
  await user.click(screen.getByText('Закрытые вопросы (1)'));
  await user.click(screen.getByRole('button', { name: `Открыть снова вопрос: ${question}` }));
  expectSummaryCounts(0, 1, 1);
});

test('статус вопроса восстанавливается после повторного запуска экрана', async () => {
  const user = userEvent.setup();
  const first = render(<Screen />);
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  first.unmount();
  render(<Screen />);
  expectSummaryCounts(1, 2, 0);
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
  expectSummaryCounts(1, 0, 0);
  await user.click(await screen.findByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Смета' }));
  expectSummaryCounts(0, 1, 0);
  expect(screen.getByText('Закрытые вопросы (1)')).toBeVisible();
});

test('повреждённое сохранение заменяется исходными демонстрационными данными', () => {
  localStorage.setItem(storageKey, 'invalid JSON');
  render(<Screen />);
  expectSummaryCounts(1, 2, 1);
});

test('запрет сохранения показывает предупреждение, но кнопки продолжают работать', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage unavailable'); });
  const user = userEvent.setup();
  render(<Screen />);
  expect(screen.getByRole('alert')).toHaveTextContent('Не удалось сохранить');
  await user.click(screen.getByRole('button', { name: `Закрыть вопрос: ${question}` }));
  expectSummaryCounts(1, 2, 0);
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
  const emptyState = await screen.findAllByText('Принятых поручений на эти даты нет.');
  expect(emptyState.length).toBeGreaterThan(0);
  emptyState.forEach(message => expect(message).toBeVisible());
  await user.click(await screen.findByRole('button', { name: 'Free' }));
  expect(screen.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
  expectSummaryCounts(0, 0, 0);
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
  const overdue = screen.getByRole('region', { name: 'Просрочено' });
  await user.click(within(overdue).getByRole('link', { name: 'К цитате ↗' }));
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
  expect(screen.getByRole('main')).toBeVisible();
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

  const container = document.createElement('div');
  document.body.appendChild(container);

  let handle!: { unmount: () => void };
  act(() => {
    handle = entry.mount(container, { basePath: '/', mode: 'demo', embedded: true });
  });
  expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
  const combobox = screen.getByRole('combobox', { name: 'Область сводки' });
  expect(combobox.id).toContain('replica-followup-');
  act(() => {
    handle.unmount();
  });

  expect(within(container).queryByRole('heading', { name: 'Сводка команды' })).toBeNull();
  const Dashboard = () => <h1>Панель хоста</h1>;
  act(() => {
    entry.mount(Dashboard, container);
  });
  expect(screen.getByRole('heading', { name: 'Панель хоста' })).toBeVisible();
  act(() => {
    entry.unmount();
  });
  expect(within(container).queryByRole('heading', { name: 'Панель хоста' })).toBeNull();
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
  const canEditQuestions = role !== 'viewer';
  const canPlanAgenda = role === 'owner' || role === 'lead';
  if (canEditQuestions) {
    expect(screen.getByRole('button', { name: /Закрыть вопрос/ })).toBeVisible();
    expect(screen.getByRole('button', { name: 'С ответом' })).toBeVisible();
  } else {
    expect(screen.queryByRole('button', { name: /Закрыть вопрос/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'С ответом' })).toBeNull();
  }
  if (canPlanAgenda) {
    expect(screen.getByRole('link', { name: 'В повестку' })).toBeVisible();
  } else {
    expect(screen.queryByRole('link', { name: 'В повестку' })).toBeNull();
  }
  if (role === 'owner') expect(screen.getByRole('group', { name: 'Предпросмотр тарифа' })).toBeVisible();
  else expect(screen.queryByRole('group', { name: 'Предпросмотр тарифа' })).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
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
    expect(within(button).queryByRole('img')).not.toBeInTheDocument();
    await user.click(button);
    expect(screen.getByRole('region', { name: heading })).toHaveFocus();
  }
  const day = screen.getByRole('button', { name: /17 декабря 2026/ });
  await user.click(day);
  expect(day).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByText('Отправить смету')).not.toBeInTheDocument();
  expect(screen.getByText('Согласовать запуск')).toBeVisible();
  expect(screen.getByText('Проверить договор')).toBeVisible();
  expectSummaryCounts(1, 2, 1);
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

function createUnconfirmedServices() {
  return {
    listMeetings: jest.fn().mockResolvedValue([
      { id: 'm1', title: 'Смета' },
      { id: 'm2', title: 'Договор' },
    ]),
    listTasks: jest.fn().mockResolvedValue([
      {
        id: 't-acc',
        meetingId: 'm1',
        meetingTitle: 'Смета',
        title: 'Принятое поручение',
        assignee: 'Анна',
        dueDate: '2026-12-18',
        status: 'todo' as const,
        assignmentState: 'accepted' as const,
      },
      {
        id: 't-pend-soon',
        meetingId: 'm1',
        meetingTitle: 'Смета',
        title: 'Ожидает ответа по смете',
        assignee: 'Иван',
        dueDate: '2026-12-18',
        status: 'todo' as const,
        assignmentState: 'pending' as const,
        source: { meetingId: 'm1', segmentId: 'seg-p1' },
      },
      {
        id: 't-pend-over',
        meetingId: 'm2',
        meetingTitle: 'Договор',
        title: 'Просрочено без ответа',
        assignee: 'Олег',
        dueDate: '2026-12-12',
        status: 'todo' as const,
        assignmentState: 'pending' as const,
        source: { meetingId: 'm2', segmentId: 'seg-p2' },
      },
      {
        id: 't-rej',
        meetingId: 'm2',
        meetingTitle: 'Договор',
        title: 'Отказ по договору',
        assignee: 'Мария',
        dueDate: '2026-12-25',
        status: 'todo' as const,
        assignmentState: 'rejected' as const,
      },
      {
        id: 't-done',
        meetingId: 'm2',
        meetingTitle: 'Договор',
        title: 'Закрытая неподтверждённая',
        assignee: 'Олег',
        dueDate: '2026-12-12',
        status: 'done' as const,
        assignmentState: 'pending' as const,
      },
    ]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };
}

test('непринятые и отклонённые поручения выводятся в отдельной группе с важностью, датой и ссылками', async () => {
  const user = userEvent.setup();
  const navigate = jest.fn();
  const liveServices = createUnconfirmedServices();

  render(
    <Screen
      context={{
        basePath: '/',
        navigate,
        services: liveServices,
        asOfDate: '2026-12-14',
        embedded: true,
      }}
    />,
  );

  const unconfirmed = await screen.findByRole('region', { name: 'Без подтверждения' });
  expect(unconfirmed).toBeVisible();
  expectSummaryCounts(0, 1, 0);
  expect(within(unconfirmed).getByText('Отказ: 1')).toBeVisible();
  expect(within(unconfirmed).getByText('Ожидают ответа: 2')).toBeVisible();
  expect(within(unconfirmed).getByText('Эти поручения ещё не приняты. Их сроки показаны отдельно.')).toBeVisible();
  expect(within(unconfirmed).queryByText('Принятое поручение')).not.toBeInTheDocument();
  expect(within(unconfirmed).queryByText('Закрытая неподтверждённая')).not.toBeInTheDocument();

  const items = within(unconfirmed).getAllByRole('listitem');
  expect(items.map((item) => within(item).getByRole('heading').textContent)).toEqual([
    'Просрочено без ответа',
    'Отказ по договору',
    'Ожидает ответа по смете',
  ]);

  expect(within(items[0]).getByText('Срок прошёл')).toBeVisible();
  expect(within(items[0]).getByText(/12\.12\.2026/)).toBeVisible();
  const overdueTaskLink = within(items[0]).getByRole('link', { name: 'К задаче' });
  expect(overdueTaskLink).toHaveAttribute('href', '/board/tasks/t-pend-over');
  await user.click(overdueTaskLink);
  expect(navigate).toHaveBeenCalledWith('/board/tasks/t-pend-over');
  await user.click(within(items[0]).getByRole('link', { name: 'К цитате ↗' }));
  expect(navigate).toHaveBeenCalledWith('/sources/m2/segments/seg-p2');

  expect(within(items[1]).getByText('Отказ')).toBeVisible();
  expect(within(items[1]).queryByText('Отказ · переназначить')).not.toBeInTheDocument();
  expect(within(items[1]).getByText(/25\.12\.2026/)).toBeVisible();
  const rejectedTaskLink = within(items[1]).getByRole('link', { name: 'К задаче' });
  expect(rejectedTaskLink).toHaveAttribute('href', '/board/tasks/t-rej');
  expect(within(items[1]).queryByRole('link', { name: 'Переназначить' })).not.toBeInTheDocument();
  await user.click(rejectedTaskLink);
  expect(navigate).toHaveBeenCalledWith('/board/tasks/t-rej');

  expect(within(items[2]).getByText('Скоро срок')).toBeVisible();
  expect(within(items[2]).getByText(/18\.12\.2026/)).toBeVisible();
  const soonTaskLink = within(items[2]).getByRole('link', { name: 'К задаче' });
  expect(soonTaskLink).toHaveAttribute('href', '/board/tasks/t-pend-soon');
  await user.click(soonTaskLink);
  expect(navigate).toHaveBeenCalledWith('/board/tasks/t-pend-soon');
});

test('фильтр области и тариф Free одинаково фильтруют принятые и неподтверждённые поручения', async () => {
  const user = userEvent.setup();
  const liveServices = createUnconfirmedServices();

  render(
    <Screen
      context={{
        basePath: '/',
        services: liveServices,
        asOfDate: '2026-12-14',
        embedded: true,
      }}
    />,
  );

  const unconfirmed = await screen.findByRole('region', { name: 'Без подтверждения' });

  await user.click(screen.getByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Смета' }));
  expect(within(unconfirmed).getByText('Ожидает ответа по смете')).toBeVisible();
  expect(within(unconfirmed).queryByText('Отказ по договору')).not.toBeInTheDocument();
  expectSummaryCounts(0, 1, 0);

  await user.click(screen.getByRole('button', { name: 'Free' }));
  await user.click(screen.getByRole('combobox', { name: 'Область сводки' }));
  await user.click(screen.getByRole('option', { name: 'Договор' }));
  expect(within(unconfirmed).getByText('Отказ по договору')).toBeVisible();
  expect(within(unconfirmed).queryByText('Ожидает ответа по смете')).not.toBeInTheDocument();
  expectSummaryCounts(0, 0, 0);
});

test('при принятии задача переходит из группы без подтверждения в ближайшие сроки ровно один раз', async () => {
  let taskListener: (() => void) | undefined;
  let currentTasks: Task[] = [
    {
      id: 't-18',
      meetingId: 'm1',
      meetingTitle: 'Планёрка',
      title: 'Подготовить отчёт',
      assignee: 'Анна',
      dueDate: '2026-12-18',
      status: 'todo',
      assignmentState: 'pending',
    },
  ];
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn(async () => currentTasks),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
    subscribe: jest.fn((entity: 'task' | 'question' | 'run', cb: () => void) => {
      if (entity === 'task') taskListener = cb;
      return () => {};
    }),
  };

  render(<Screen context={{ basePath: '/', services, asOfDate: '2026-12-14', embedded: true }} />);
  const unconfirmed = await screen.findByRole('region', { name: 'Без подтверждения' });
  expect(within(unconfirmed).getByText('Подготовить отчёт')).toBeVisible();
  expectSummaryCounts(0, 0, 0);

  currentTasks = [{ ...currentTasks[0], assignmentState: 'accepted' }];
  await act(async () => {
    taskListener?.();
  });

  expect(await screen.findByRole('region', { name: 'Ближайшие сроки' })).toHaveTextContent('Подготовить отчёт');
  expect(screen.queryByRole('region', { name: 'Без подтверждения' })).not.toBeInTheDocument();
  expectSummaryCounts(0, 1, 0);
});

test('тариф явно отмечен как предпросмотр и демонстрация без оформления подписки', () => {
  render(<Screen />);
  expect(screen.getByRole('group', { name: 'Предпросмотр тарифа' })).toBeVisible();
  const tariffCard = screen.getByRole('region', { name: 'Командный тариф' });
  expect(within(tariffCard).getByText('Демонстрация')).toBeVisible();
  expect(within(tariffCard).getByText(/не оформляет подписку/)).toBeVisible();
});

test.each([
  ['owner' as const, true],
  ['lead' as const, true],
  ['member' as const, false],
  ['viewer' as const, false],
  [undefined, false],
])('при отказе подпись «Переназначить» показывается только для owner/lead (роль: %s)', async (role, canReassign) => {
  const user = userEvent.setup();
  const navigate = jest.fn();
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Договор' }]),
    listTasks: jest.fn().mockResolvedValue([
      {
        id: 't-rej',
        meetingId: 'm1',
        meetingTitle: 'Договор',
        title: 'Отказ по договору',
        assignee: 'Мария',
        dueDate: '2026-12-25',
        status: 'todo',
        assignmentState: 'rejected',
      },
    ]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };

  render(
    <Screen
      context={{
        basePath: '/',
        navigate,
        services,
        asOfDate: '2026-12-14',
        embedded: true,
        ...(role ? { auth: { role } } : {}),
      }}
    />,
  );

  const unconfirmed = await screen.findByRole('region', { name: 'Без подтверждения' });
  const item = within(unconfirmed).getByRole('listitem');
  if (canReassign) {
    expect(within(item).getByText('Отказ · переназначить')).toBeVisible();
    expect(within(item).queryByText('Отказ')).not.toBeInTheDocument();
    const link = within(item).getByRole('link', { name: 'Переназначить' });
    expect(link).toHaveAttribute('href', '/board/tasks/t-rej');
    expect(within(item).queryByRole('link', { name: 'К задаче' })).not.toBeInTheDocument();
    await user.click(link);
    expect(navigate).toHaveBeenCalledWith('/board/tasks/t-rej');
  } else {
    expect(within(item).getByText('Отказ')).toBeVisible();
    expect(within(item).queryByText('Отказ · переназначить')).not.toBeInTheDocument();
    const link = within(item).getByRole('link', { name: 'К задаче' });
    expect(link).toHaveAttribute('href', '/board/tasks/t-rej');
    expect(within(item).queryByRole('link', { name: 'Переназначить' })).not.toBeInTheDocument();
    await user.click(link);
    expect(navigate).toHaveBeenCalledWith('/board/tasks/t-rej');
  }
});

test('возврат во вкладку запускает одну серию чтений', async () => {
  const services = {
    listTasks: jest.fn().mockResolvedValue([]), listMeetings: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([]), setQuestionStatus: jest.fn(),
  };
  render(<Screen context={{ basePath: '/', services }} />);
  await screen.findByRole('heading', { name: 'Сводка команды' });
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
  });
  expect(services.listTasks).toHaveBeenCalledTimes(2);
  expect(services.listMeetings).toHaveBeenCalledTimes(2);
  expect(services.listQuestions).toHaveBeenCalledTimes(2);
});

test('зависшее чтение по фокусу, перекрытое событием, не блокирует следующий возврат во вкладку и не перезаписывает свежие данные', async () => {
  let onTask: (() => void) | undefined;
  let resolveSlowTasks!: (value: Task[]) => void;
  const staleTask: Task = {
    id: 't-stale',
    meetingId: 'm1',
    meetingTitle: 'Планёрка',
    title: 'Устаревшая задача из зависшего чтения',
    assignee: 'Анна',
    dueDate: '2026-12-11',
    status: 'todo',
    assignmentState: 'accepted',
  };
  const eventTask: Task = {
    id: 't-event',
    meetingId: 'm1',
    meetingTitle: 'Планёрка',
    title: 'Задача после события',
    assignee: 'Анна',
    dueDate: '2026-12-11',
    status: 'todo',
    assignmentState: 'accepted',
  };
  const freshTask: Task = {
    id: 't-fresh',
    meetingId: 'm1',
    meetingTitle: 'Планёрка',
    title: 'Свежая задача после возврата во вкладку',
    assignee: 'Анна',
    dueDate: '2026-12-11',
    status: 'todo',
    assignmentState: 'accepted',
  };
  const listTasks = jest.fn()
    .mockResolvedValueOnce([])
    .mockImplementationOnce(() => new Promise<Task[]>((resolve) => { resolveSlowTasks = resolve; }))
    .mockResolvedValueOnce([eventTask])
    .mockResolvedValueOnce([freshTask]);
  const services = {
    listTasks,
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
    subscribe: jest.fn((entity: 'task' | 'question' | 'run', cb: () => void) => {
      if (entity === 'task') onTask = cb;
      return () => {};
    }),
  };
  render(<Screen context={{ basePath: '/', services, asOfDate: '2026-12-11' }} />);
  await screen.findByRole('heading', { name: 'Сводка команды' });

  act(() => { window.dispatchEvent(new Event('focus')); });
  expect(listTasks).toHaveBeenCalledTimes(2);

  await act(async () => { onTask?.(); });
  expect(listTasks).toHaveBeenCalledTimes(3);
  expect(await screen.findByText('Задача после события')).toBeVisible();

  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(listTasks).toHaveBeenCalledTimes(4);
  expect(await screen.findByText('Свежая задача после возврата во вкладку')).toBeVisible();

  await act(async () => { resolveSlowTasks([staleTask]); });
  expect(screen.getByText('Свежая задача после возврата во вкладку')).toBeVisible();
  expect(screen.queryByText('Устаревшая задача из зависшего чтения')).not.toBeInTheDocument();
});

test('фокус во время сохранения статуса вопроса не откатывает сохранённый статус устаревшим чтением', async () => {
  const user = userEvent.setup();
  const openQ = {
    id: 'q1',
    meetingId: 'm1',
    meetingTitle: 'Планёрка',
    text: 'Язык релиза?',
    status: 'open' as const,
    revision: 1,
  };
  const closedQ = { ...openQ, status: 'closed' as const, revision: 2 };
  let resolveSave!: (value: typeof closedQ) => void;
  let resolveStaleQuestions!: (value: (typeof openQ)[]) => void;
  const listQuestions = jest.fn()
    .mockResolvedValueOnce([openQ])
    .mockImplementationOnce(() => new Promise((resolve) => { resolveStaleQuestions = resolve; }))
    .mockResolvedValueOnce([closedQ]);
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions,
    setQuestionStatus: jest.fn(() => new Promise<typeof closedQ>((resolve) => { resolveSave = resolve; })),
  };

  render(<Screen context={{ basePath: '/', services }} />);
  await screen.findByText('Язык релиза?');
  expectSummaryCounts(0, 0, 1);

  // Trigger a slow focus read before save completes
  act(() => { window.dispatchEvent(new Event('focus')); });
  expect(listQuestions).toHaveBeenCalledTimes(2);

  // Save question status while the stale focus read is still in flight
  await user.click(screen.getByRole('button', { name: 'Закрыть вопрос: Язык релиза?' }));
  expect(services.setQuestionStatus).toHaveBeenCalledTimes(1);
  await act(async () => { resolveSave(closedQ); });
  expectSummaryCounts(0, 0, 0);

  // Stale focus read resolves late with old 'open' status — must NOT revert to 1
  await act(async () => { resolveStaleQuestions([openQ]); });
  expectSummaryCounts(0, 0, 0);
});

function createHorizonAndFilterServices() {
  return {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([
      {
        id: 't-over',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Просроченная смета',
        assignee: 'Анна',
        assigneeUserId: 'u-anna',
        dueDate: '2026-12-10',
        status: 'todo' as const,
        assignmentState: 'accepted' as const,
      },
      {
        id: 't-today',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Задача на сегодня',
        assignee: 'Анна',
        assigneeUserId: 'u-anna',
        dueDate: '2026-12-11',
        status: 'todo' as const,
        assignmentState: 'accepted' as const,
      },
      {
        id: 't-10d',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Задача через 10 дней',
        assignee: 'Борис',
        assigneeUserId: 'u-boris',
        dueDate: '2026-12-21',
        status: 'todo' as const,
        assignmentState: 'accepted' as const,
      },
      {
        id: 't-30d',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Дальняя задача',
        assignee: 'Борис',
        assigneeUserId: 'u-boris',
        dueDate: '2027-01-10',
        status: 'todo' as const,
        assignmentState: 'accepted' as const,
      },
      {
        id: 't-arch',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Архивная задача',
        assignee: 'Анна',
        dueDate: '2026-12-09',
        status: 'todo' as const,
        assignmentState: 'accepted' as const,
        archived: true,
      },
      {
        id: 't-rej',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Отклонённый договор',
        assignee: 'Борис',
        dueDate: '2026-12-15',
        status: 'todo' as const,
        assignmentState: 'rejected' as const,
        rejectionReason: 'Не моя зона ответственности',
      },
    ]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };
}

test('горизонт сроков переключает окно предстоящих задач, скрывает архивные и показывает причину отказа', async () => {
  const user = userEvent.setup();
  const liveServices = createHorizonAndFilterServices();

  render(
    <Screen
      context={{
        basePath: '/',
        services: liveServices,
        asOfDate: '2026-12-11',
        embedded: true,
        auth: { role: 'owner', user: { id: 'u-anna', name: 'Анна' } },
      }}
    />,
  );

  expect(await screen.findByText('Просроченная смета')).toBeVisible();
  expect(screen.queryByText('Архивная задача')).not.toBeInTheDocument();
  expect(screen.getByText(/Не моя зона ответственности/)).toBeVisible();

  // Default 7d horizon shows today's task but not 10d or 30d
  expect(screen.getByText('Задача на сегодня')).toBeVisible();
  expect(screen.queryByText('Задача через 10 дней')).not.toBeInTheDocument();

  // Switch to 14d horizon -> includes 10d task
  await user.click(screen.getByRole('button', { name: '14 дней' }));
  expect(screen.getByText('Задача через 10 дней')).toBeVisible();
  expect(screen.queryByText('Дальняя задача')).not.toBeInTheDocument();

  // Switch to All -> includes 30d task
  await user.click(screen.getByRole('button', { name: 'Все' }));
  expect(screen.getByText('Дальняя задача')).toBeVisible();

  // Switch to Today -> only today's task in upcoming
  await user.click(screen.getByRole('button', { name: 'Сегодня' }));
  expect(screen.getByText('Задача на сегодня')).toBeVisible();
  expect(screen.queryByText('Задача через 10 дней')).not.toBeInTheDocument();
});

test('просроченное и отклонённое поручения можно вынести в повестку', async () => {
  const user = userEvent.setup();
  const navigate = jest.fn();
  const liveServices = createHorizonAndFilterServices();

  render(
    <Screen
      context={{
        basePath: '/',
        navigate,
        services: liveServices,
        asOfDate: '2026-12-11',
        embedded: true,
        auth: { role: 'owner', user: { id: 'u-anna', name: 'Анна' } },
      }}
    />,
  );

  expect(await screen.findByText('Просроченная смета')).toBeVisible();
  for (const [name, id] of [['Просрочено', 't-over'], ['Без подтверждения', 't-rej']] as const) {
    const section = screen.getByRole('region', { name });
    await user.click(within(section).getByRole('link', { name: 'Вынести в повестку' }));
    expect(navigate).toHaveBeenLastCalledWith(`/agendas/new?taskId=${id}`);
  }
});

test('фильтр по исполнителю «Мои» оставляет только поручения текущего пользователя', async () => {
  const user = userEvent.setup();
  const liveServices = createHorizonAndFilterServices();

  render(
    <Screen
      context={{
        basePath: '/',
        services: liveServices,
        asOfDate: '2026-12-11',
        embedded: true,
        auth: { role: 'owner', user: { id: 'u-anna', name: 'Анна' } },
      }}
    />,
  );

  expect(await screen.findByText('Просроченная смета')).toBeVisible();
  expect(screen.getByText('Отклонённый договор')).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Мои' }));
  expect(screen.getByText('Просроченная смета')).toBeVisible();
  expect(screen.queryByText('Отклонённый договор')).not.toBeInTheDocument();
});

test('ссылка на вопрос прокручивает сводку до нужного вопроса среди нескольких', async () => {
  const questions = [
    { id: 'q1', text: 'Кто ведёт демо?' },
    { id: 'q2', text: 'Когда фиксируем релиз?' },
  ].map(item => ({ ...item, meetingId: 'm1', meetingTitle: 'Планёрка', status: 'open' as const, revision: 1 }));
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue(questions),
    setQuestionStatus: jest.fn(),
  };
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
  const scrolled: HTMLElement[] = [];
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value(this: HTMLElement) { scrolled.push(this); },
  });
  try {
    render(<Screen context={{ basePath: '/', route: '/followup?questionId=q2', services, embedded: true }} />);
    const wanted = await screen.findByText(questions[1].text);
    const other = screen.getByText(questions[0].text);
    expect(scrolled.some(target => target.contains(wanted) && !target.contains(other))).toBe(true);
  } finally {
    if (original) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', original);
    else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  }
});

function createQuestionAndBillingServices() {
  const openQ = {
    id: 'q-focus',
    meetingId: 'm1',
    meetingTitle: 'Планёрка',
    text: 'Когда фиксируем релиз?',
    status: 'open' as const,
    revision: 1,
  };
  const savedDigest = {
    scopeTitle: 'Планёрка',
    asOfDate: '2026-12-11',
    headline: 'Сохранённый серверный дайджест',
    highlights: [],
    risks: [],
    nextSteps: [],
    shareText: 'Сохранённый серверный дайджест',
    mode: 'manual' as const,
    savedAt: '2026-12-11T10:00:00Z',
  };
  return {
    listMeetings: jest.fn().mockResolvedValue([
      { id: 'm1', title: 'Планёрка' },
      { id: 'm2', title: 'Ретро' },
    ]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([openQ]),
    setQuestionStatus: jest.fn().mockResolvedValue({
      ...openQ,
      status: 'closed' as const,
      answer: 'Релиз перенесён на понедельник',
      revision: 2,
    }),
    getLatestDigest: jest.fn().mockResolvedValue(savedDigest),
  };
}

test('автозагрузка сохранённого дайджеста и баннер серверного тарифа Free', async () => {
  const user = userEvent.setup();
  const navigate = jest.fn();
  const liveServices = createQuestionAndBillingServices();

  render(
    <Screen
      context={{
        basePath: '/',
        route: '/followup',
        navigate,
        services: liveServices,
        asOfDate: '2026-12-11',
        embedded: true,
        auth: { role: 'owner' },
        billing: { plan: 'free', monthlyRunsUsed: 1, monthlyRunsLimit: 3 },
      }}
    />,
  );

  expect(await screen.findByText('Сохранённый серверный дайджест')).toBeVisible();
  expect(liveServices.getLatestDigest).toHaveBeenCalledWith('m1');

  expect(screen.queryByRole('group', { name: 'Предпросмотр тарифа' })).not.toBeInTheDocument();
  expect(screen.queryByText('Бесплатный тариф')).not.toBeInTheDocument();
  const planBtn = screen.getByRole('button', { name: 'Настроить тариф' });
  await user.click(planBtn);
  expect(navigate).toHaveBeenCalledWith('/team');
});

test('закрытие вопроса с ответом, сброс черновика при отмене и отображение ответа в закрытых', async () => {
  const user = userEvent.setup();
  const liveServices = createQuestionAndBillingServices();

  render(
    <Screen
      context={{
        basePath: '/',
        route: '/followup',
        services: liveServices,
        asOfDate: '2026-12-11',
        embedded: true,
        auth: { role: 'member' },
      }}
    />,
  );

  expect(await screen.findByText('Когда фиксируем релиз?')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Закрыть вопрос: Когда фиксируем релиз?' })).toBeEnabled();

  await user.click(screen.getByRole('button', { name: 'С ответом' }));
  const close = { name: 'Закрыть вопрос: Когда фиксируем релиз?' };
  expect(screen.queryByRole('button', close)).not.toBeInTheDocument();
  await user.type(screen.getByLabelText('Ответ или итог решения'), 'Черновик');
  await user.click(screen.getByRole('button', { name: 'Отмена' }));
  expect(liveServices.setQuestionStatus).not.toHaveBeenCalled();
  expect(screen.getByRole('button', close)).toBeEnabled();

  await user.click(screen.getByRole('button', { name: 'С ответом' }));
  expect(screen.getByLabelText('Ответ или итог решения')).toHaveValue('');
  await user.type(screen.getByLabelText('Ответ или итог решения'), 'Релиз перенесён на понедельник');
  await user.click(screen.getByRole('button', { name: 'Сохранить и закрыть' }));

  expect(liveServices.setQuestionStatus).toHaveBeenCalledTimes(1);
  expect(liveServices.setQuestionStatus).toHaveBeenCalledWith(
    expect.objectContaining({
      questionId: 'q-focus',
      status: 'closed',
      answer: 'Релиз перенесён на понедельник',
    }),
  );

  await user.click(screen.getByText('Закрытые вопросы (1)'));
  expect(screen.getByText(/Релиз перенесён на понедельник/)).toBeVisible();
});

test.each([
  ['403', 'Недостаточно прав (HTTP 403)'],
  ['500', 'Ошибка сервера (HTTP 500)'],
])('ошибка %s при setQuestionStatus оставляет вопрос открытым и показывает сообщение об ошибке', async (_code, message) => {
  const user = userEvent.setup();
  const openQ = {
    id: 'q-err',
    meetingId: 'm1',
    meetingTitle: 'Планёрка',
    text: 'Нужен ли резерв?',
    status: 'open' as const,
    revision: 1,
  };
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([openQ]),
    setQuestionStatus: jest.fn().mockRejectedValue(new Error(message)),
  };

  render(
    <Screen
      context={{
        basePath: '/',
        services,
        asOfDate: '2026-12-11',
        embedded: true,
        auth: { role: 'member' },
      }}
    />,
  );

  expect(await screen.findByText('Нужен ли резерв?')).toBeVisible();
  expectSummaryCounts(0, 0, 1);

  await user.click(screen.getByRole('button', { name: 'Закрыть вопрос: Нужен ли резерв?' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expectSummaryCounts(0, 0, 1);
  expect(screen.getByRole('button', { name: 'Закрыть вопрос: Нужен ли резерв?' })).toBeEnabled();
});

test('отключённый от DOM экран в warm-cache не запускает перезагрузку по focus и visibilitychange', async () => {
  const services = {
    listMeetings: jest.fn().mockResolvedValue([]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };

  const { container, unmount } = render(
    <Screen context={{ basePath: '/', services, embedded: true }} />,
  );
  await screen.findByRole('heading', { name: 'Сводка команды' });
  expect(services.listTasks).toHaveBeenCalledTimes(1);

  const parent = container.parentElement!;
  container.remove();
  expect(container.isConnected).toBe(false);

  await act(async () => {
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(services.listTasks).toHaveBeenCalledTimes(1);

  parent.appendChild(container);
  expect(container.isConnected).toBe(true);

  await act(async () => {
    window.dispatchEvent(new Event('focus'));
  });
  expect(services.listTasks).toHaveBeenCalledTimes(2);
  unmount();
});

test('некорректная календарная дата срока отображается как «Срок не указан» и не вызывает сбой', async () => {
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([
      {
        id: 't-bad',
        meetingId: 'm1',
        meetingTitle: 'Планёрка',
        title: 'Поручение с битой датой',
        assignee: 'Анна',
        dueDate: '2026-02-31',
        status: 'todo' as const,
        assignmentState: 'pending' as const,
      },
    ]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };

  render(<Screen context={{ basePath: '/', services, asOfDate: '2026-99-99', embedded: true }} />);
  const unconfirmed = await screen.findByRole('region', { name: 'Без подтверждения' });
  expect(within(unconfirmed).getByText('Поручение с битой датой')).toBeVisible();
  expect(within(unconfirmed).getByText(/Срок не указан/)).toBeVisible();
  expect(within(unconfirmed).queryByText(/31\.02\.2026/)).not.toBeInTheDocument();
});

test('переключение команды через rerender сбрасывает данные команды A и отменяет её запрос по AbortSignal', async () => {
  let teamASignal: AbortSignal | undefined;
  let resolveTeamALate!: (tasks: Array<{ id: string; meetingId: string; title: string; dueDate: string; status: 'todo'; assignmentState: 'accepted' }>) => void;
  let teamACall = 0;
  const servicesA = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm-a', title: 'Встреча команды A' }]),
    listTasks: jest.fn((signal?: AbortSignal) => {
      teamASignal = signal;
      teamACall += 1;
      if (teamACall === 1) {
        return Promise.resolve([
          { id: 't-a', meetingId: 'm-a', title: 'Секрет команды A', dueDate: '2026-12-10', status: 'todo' as const, assignmentState: 'accepted' as const },
        ]);
      }
      return new Promise<Array<{ id: string; meetingId: string; title: string; dueDate: string; status: 'todo'; assignmentState: 'accepted' }>>((r) => {
        resolveTeamALate = r;
      });
    }),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };
  const servicesB = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm-b', title: 'Встреча команды B' }]),
    listTasks: jest.fn().mockResolvedValue([
      { id: 't-b', meetingId: 'm-b', title: 'Задача команды B', dueDate: '2026-12-10', status: 'todo' as const, assignmentState: 'accepted' as const },
    ]),
    listQuestions: jest.fn().mockResolvedValue([]),
    setQuestionStatus: jest.fn(),
  };

  const view = render(
    <Screen context={{ basePath: '/', services: servicesA, auth: { role: 'owner', team: { id: 'team-a' } }, asOfDate: '2026-12-14', embedded: true }} />,
  );
  expect(await screen.findByText('Секрет команды A')).toBeVisible();

  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(teamASignal?.aborted).toBe(false);

  view.rerender(
    <Screen context={{ basePath: '/', services: servicesB, auth: { role: 'owner', team: { id: 'team-b' } }, asOfDate: '2026-12-14', embedded: true }} />,
  );
  expect(teamASignal?.aborted).toBe(true);
  expect(await screen.findByText('Задача команды B')).toBeVisible();
  expect(screen.queryByText('Секрет команды A')).not.toBeInTheDocument();

  await act(async () => {
    resolveTeamALate([
      { id: 't-a-late', meetingId: 'm-a', title: 'Поздний секрет команды A', dueDate: '2026-12-10', status: 'todo', assignmentState: 'accepted' },
    ]);
  });
  expect(screen.queryByText('Поздний секрет команды A')).not.toBeInTheDocument();
  expect(screen.getByText('Задача команды B')).toBeVisible();
});

test('двойной клик по «Закрыть вопрос» отправляет только один запрос мутации', async () => {
  let resolveSave!: (q: { id: string; meetingId: string; text: string; status: 'closed'; revision: number }) => void;
  const setQuestionStatus = jest.fn(
    () => new Promise<{ id: string; meetingId: string; text: string; status: 'closed'; revision: number }>((r) => { resolveSave = r; }),
  );
  const services = {
    listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([
      { id: 'q1', meetingId: 'm1', text: 'Утвердить бюджет', status: 'open' as const, revision: 1 },
    ]),
    setQuestionStatus,
  };

  render(<Screen context={{ basePath: '/', services, auth: { role: 'owner' }, asOfDate: '2026-12-14', embedded: true }} />);
  const closeBtn = await screen.findByRole('button', { name: 'Закрыть вопрос: Утвердить бюджет' });
  fireEvent.click(closeBtn);
  fireEvent.click(closeBtn);
  expect(setQuestionStatus).toHaveBeenCalledTimes(1);

  await act(async () => {
    resolveSave({ id: 'q1', meetingId: 'm1', text: 'Утвердить бюджет', status: 'closed', revision: 2 });
  });
  expect(await screen.findByText('Закрытые вопросы (1)')).toBeVisible();
});
