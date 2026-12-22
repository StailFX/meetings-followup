import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screen from '../src/Screen';
import * as entry from '../src/entry';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete window.System;
});

test.each([
  ['owner', false, false],
  ['lead', false, false],
  ['member', true, false],
  ['viewer', true, false],
  ['lead', true, true],
] as const)('повестка для роли %s при agenda=%s', async (role, agenda, allowed) => {
  const task = { meetingId: 'm1', dueDate: '2026-12-10', status: 'todo', assignee: 'Анна' };
  const services = {
    listTasks: jest.fn().mockResolvedValue([
      { ...task, id: 'a', title: 'Смета', assignmentState: 'accepted' },
      { ...task, id: 'b', title: 'Договор', assignmentState: 'rejected' },
    ]),
    listQuestions: jest.fn().mockResolvedValue([
      { id: 'q', meetingId: 'm1', text: 'Когда релиз?', status: 'open' },
    ]),
    setQuestionStatus: jest.fn(),
  };
  render(<Screen context={{
    services, embedded: true, navigate: jest.fn(), auth: { role }, flags: { agenda }, asOfDate: '2026-12-11',
  }} />);

  expect(await screen.findByText('Когда релиз?')).toBeVisible();
  expect(screen.getByText('Смета')).toBeVisible();
  expect(screen.getByText('Договор')).toBeVisible();
  expect(screen.queryAllByRole('link', { name: /в повестку/i })).toHaveLength(allowed ? 3 : 0);
});

test.each([
  ['owner' as const, undefined, true],
  ['lead' as const, undefined, true],
  ['member' as const, undefined, true],
  ['viewer' as const, undefined, false],
  ['member' as const, ['question:answer'] as const, true],
  ['member' as const, [] as const, false],
  ['viewer' as const, ['question:answer'] as const, true],
])('права на ответ и закрытие вопросов для роли %s (permissions=%j)', async (role, permissions, allowed) => {
  const services = {
    listTasks: jest.fn().mockResolvedValue([]),
    listQuestions: jest.fn().mockResolvedValue([
      { id: 'q1', meetingId: 'm1', text: 'Когда релиз?', status: 'open', revision: 1 },
    ]),
    setQuestionStatus: jest.fn(),
  };
  render(
    <Screen
      context={{
        services,
        embedded: true,
        auth: permissions !== undefined ? { role, permissions } : { role },
        asOfDate: '2026-12-11',
      }}
    />,
  );

  expect(await screen.findByText('Когда релиз?')).toBeVisible();
  if (allowed) {
    expect(screen.getByRole('button', { name: 'Закрыть вопрос: Когда релиз?' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'С ответом' })).toBeVisible();
  } else {
    expect(screen.queryByRole('button', { name: 'Закрыть вопрос: Когда релиз?' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'С ответом' })).not.toBeInTheDocument();
  }
});

describe('Monetization feature flag', () => {
  test('при monetizationEnabled={false} скрывает выбор тарифа и карточку квоты, сохраняя всю сводку команды', async () => {
    const user = userEvent.setup();
    render(<Screen monetizationEnabled={false} />);

    expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
    expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
    expect(screen.queryByText('Бесплатный тариф')).not.toBeInTheDocument();
    expect(screen.queryByText(/Осталось разборов:/)).not.toBeInTheDocument();

    // Фильтр области, KPI, поручения и вопросы продолжают работать
    expect(screen.getByLabelText('Область сводки')).toBeVisible();
    expect(screen.getByText('Отправить смету')).toBeVisible();
    expect(screen.getByText('Проверить договор')).toBeVisible();
    await user.click(
      screen.getByRole('button', {
        name: 'Закрыть вопрос: Какой язык нужен для второй версии?',
      }),
    );
    expect(screen.getByText('Закрытые вопросы (2)')).toBeVisible();
  });

  test('поддерживает отключение монетизации через context.flags.monetization', () => {
    render(<Screen context={{ basePath: '/', flags: { monetization: false } }} />);
    expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();
  });
});

describe('Live monetization usage quota', () => {
  test('расход приходит только от хоста и обновляется независимо от числа встреч', async () => {
    const user = userEvent.setup();
    const liveServices = {
      listMeetings: jest.fn().mockResolvedValue([
        { id: 'm1', title: 'Планёрка' },
        { id: 'm2', title: 'Дизайн-ревью' },
        { id: 'm3', title: 'Спринт' },
      ]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
    };

    const context = { basePath: '/', services: liveServices, embedded: true };
    const { rerender } = render(<Screen context={context} />);
    expect(await screen.findByText('Командный тариф')).toBeVisible();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByText(/Осталось разборов:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    rerender(<Screen context={context} usedRunsCount={3} />);
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('27 из 30');
    const progress = screen.getByRole('progressbar', { name: 'Использованные разборы' });
    expect(progress).toHaveAttribute('aria-valuenow', '3');
    expect(progress).toHaveAttribute('aria-valuemax', '30');
    expect(progress).toHaveAttribute('aria-valuetext', '3 из 30 · 10%');
    expect(progress).toBeVisible();

    rerender(<Screen context={context} usedRunsCount={30} />);
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('0 из 30');
    expect(screen.getByRole('status')).toHaveTextContent('Лимит разборов исчерпан');

    rerender(<Screen context={context} usedRunsCount={3} />);
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('27 из 30');

    await user.click(screen.getByRole('button', { name: 'Free' }));
    expect(screen.getByText(/Осталось разборов:/)).toHaveTextContent('0 из 3');
  });

  test('стенд не подменяет месячный расход общим числом встреч из /api/runs', async () => {
    globalThis.fetch = jest.fn(async (path: RequestInfo | URL) => {
      const url = String(path);
      if (url === '/api/session') return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
      if (url === '/api/runs') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            meetings: [
              { id: 'm1', title: 'Встреча 1' },
              { id: 'm2', title: 'Встреча 2' },
              { id: 'm3', title: 'Встреча 3' },
            ],
          }),
        } as Response;
      }
      if (url === '/api/tasks') return { ok: true, status: 200, json: async () => ({ tasks: [] }) } as Response;
      return { ok: true, status: 200, json: async () => ({ questions: [] }) } as Response;
    });

    render(<Screen mode="stand" />);
    expect(await screen.findByText('Командный тариф')).toBeVisible();
    expect(screen.queryByText(/Осталось разборов:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});

describe('Монтирование сводки', () => {
  test('после размонтирования поздний ответ BroJS не меняет навигацию и тариф нового экрана', async () => {
    let finish!: (value: unknown) => void;
    const pending = new Promise(resolve => { finish = resolve; });
    const load = jest.fn().mockReturnValueOnce(pending).mockResolvedValueOnce({
      getFeatureValue: () => ({ on: false }),
      getNavigationValue: (key: string) =>
        key === 'meetings-protocol.main' ? '/meetings-protocol' : '/meetings-board',
    });
    window.System = { import: load };
    globalThis.fetch = jest.fn(async (path: RequestInfo | URL) => ({
      ok: true, status: 200,
      json: async () => {
        switch (String(path)) {
          case '/api/session': return { ok: true };
          case '/api/runs': return { meetings: [] };
          case '/api/tasks': return { tasks: [] };
          case '/api/questions': return { questions: [] };
          default: throw new Error(`Unexpected request: ${path}`);
        }
      },
    } as Response));

    const host = document.createElement('div');
    document.body.appendChild(host);
    try {
      act(() => entry.mount(entry.default.default, host));
      act(entry.unmount);
      await act(async () => entry.mount(entry.default.default, host));
      expect(load).toHaveBeenCalledTimes(2);
      expect(await screen.findByRole('heading', { name: 'Сводка команды' })).toBeVisible();
      expect(screen.getByRole('link', { name: 'Разбор встреч' })).toHaveAttribute('href', '/meetings-protocol');
      await act(async () => {
        finish({ getFeatureValue: () => true, getNavigationValue: () => '/stale' });
      });
      expect(screen.getByRole('link', { name: 'Разбор встреч' })).toHaveAttribute('href', '/meetings-protocol');
      expect(screen.getByRole('link', { name: 'Доска задач' })).toHaveAttribute('href', '/meetings-board');
      expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    } finally {
      act(entry.unmount);
      host.remove();
    }
  });

  test('embedded mount передаёт flags.monetization={false} в Screen', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    let handle!: { unmount: () => void };
    act(() => {
      handle = entry.mount(container, {
        basePath: '/',
        mode: 'demo',
        embedded: true,
        flags: { monetization: false },
      });
    });
    expect(screen.queryByLabelText('Предпросмотр тарифа')).not.toBeInTheDocument();
    expect(screen.queryByText('Командный тариф')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Сводка команды' })).toBeVisible();

    act(() => {
      handle.unmount();
    });
    container.remove();
  });
});
