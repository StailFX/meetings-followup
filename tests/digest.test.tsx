import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Screen from '../src/Screen';
import type { FollowupDigest } from '../src/followup';

const FIXED_AS_OF_DATE = '2026-12-14';
const originalFetch = globalThis.fetch;
const originalClipboard = navigator.clipboard;

afterEach(() => {
  globalThis.fetch = originalFetch;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: originalClipboard,
  });
  window.history.replaceState({}, '', '/');
});

function mockClipboard() {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  return writeText;
}

describe('Follow-up Digest UI & aiParse toggle', () => {
  test('в stand-режиме собирает live-дайджест, рендерит секции и ссылки', async () => {
    const user = userEvent.setup();
    const asOfDate = FIXED_AS_OF_DATE;
    const fetcher = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/session') {
        return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
      }
      if (url === '/api/runs') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            meetings: [
              { id: 'm1', title: 'Смета' },
              { id: 'm2', title: 'Договор' },
            ],
          }),
        } as Response;
      }
      if (url === '/api/tasks') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            tasks: [
              {
                id: 't-risk',
                meetingId: 'm1',
                title: 'Закрыть смету',
                assignee: 'Анна',
                dueDate: '2026-12-01',
                status: 'todo',
                assignmentState: 'accepted',
              },
              {
                id: 't-next',
                meetingId: 'm2',
                title: 'Согласовать договор',
                assignee: 'Олег',
                dueDate: asOfDate,
                status: 'todo',
                assignmentState: 'accepted',
              },
            ],
          }),
        } as Response;
      }
      if (url === '/api/questions') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            questions: [
              {
                id: 'q-src',
                meetingId: 'm1',
                text: 'Нужен ли резерв по смете?',
                status: 'open',
                source: { meetingId: 'm1', segmentId: 'seg-q1' },
              },
              {
                id: 'q-plain',
                meetingId: 'm2',
                text: 'Кто согласует SLA?',
                status: 'open',
              },
            ],
          }),
        } as Response;
      }
      if (url === '/api/followup/digest' && init?.method === 'POST') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            scopeTitle: 'Все встречи команды',
            asOfDate,
            headline: 'Ключевой риск по смете и два открытых вопроса на контроле.',
            risks: [
              {
                text: 'Просрочено: Закрыть смету — Анна',
                ref: { kind: 'task', id: 't-risk', meetingId: 'm1' },
              },
            ],
            nextSteps: [
              {
                text: 'Ближайший срок: Согласовать договор — Олег',
                ref: { kind: 'task', id: 't-next', meetingId: 'm2' },
              },
            ],
            highlights: [
              {
                text: 'Открытый вопрос: Нужен ли резерв по смете?',
                ref: { kind: 'question', id: 'q-src', meetingId: 'm1' },
              },
              {
                text: 'Открытый вопрос: Кто согласует SLA?',
                ref: { kind: 'question', id: 'q-plain', meetingId: 'm2' },
              },
            ],
            shareText: 'Сводка: Все встречи команды\nКлючевой риск по смете и два открытых вопроса на контроле.',
            mode: 'live',
            agentMeta: {
              model: 'GigaChat-Max',
              attempts: 1,
              repairs: 0,
              durationMs: 320,
            },
          }),
        } as Response;
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    globalThis.fetch = fetcher;

    render(<Screen mode="stand" context={{ asOfDate }} />);
    await screen.findByText('Закрыть смету');
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });

    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));

    expect(
      await within(digestRegion).findByText('Ключевой риск по смете и два открытых вопроса на контроле.'),
    ).toBeVisible();
    expect(within(digestRegion).getByText('Автосводка')).toBeVisible();
    expect(within(digestRegion).getByText('Риски')).toBeVisible();
    expect(within(digestRegion).getByText('Ближайшие шаги')).toBeVisible();
    expect(within(digestRegion).getByText('Открытые вопросы')).toBeVisible();
    expect(within(digestRegion).getByText('Просрочено: Закрыть смету — Анна')).toBeVisible();
    expect(within(digestRegion).getByText('Ближайший срок: Согласовать договор — Олег')).toBeVisible();
    expect(within(digestRegion).queryByText(/GigaChat/i)).not.toBeInTheDocument();

    const taskLinks = within(digestRegion).getAllByRole('link', { name: 'К задаче' });
    expect(taskLinks.map((node) => node.getAttribute('href'))).toEqual([
      '/board/tasks/t-risk',
      '/board/tasks/t-next',
    ]);
    expect(within(digestRegion).getByRole('link', { name: 'К цитате ↗' })).toHaveAttribute(
      'href',
      '/sources/m1/segments/seg-q1',
    );
    expect(within(digestRegion).getByRole('link', { name: 'К вопросам' })).toHaveAttribute(
      'href',
      '#rf-questions',
    );
    expect(within(digestRegion).getByRole('button', { name: 'Обновить дайджест' })).toBeVisible();

    const digestCall = fetcher.mock.calls.find(([url]) => String(url) === '/api/followup/digest');
    expect(JSON.parse(String(digestCall?.[1]?.body))).toEqual({
      meetingId: null,
      asOfDate,
      mode: 'live',
    });
    expect(fetcher.mock.calls.filter(([url]) => String(url) === '/api/session')).toHaveLength(1);
  });

  test('ссылка вопроса без source прокручивает к #rf-questions, а кнопка копирует shareText', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const liveServices = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([
        { id: 'q-plain', meetingId: 'm1', text: 'Кто согласует SLA?', status: 'open' },
      ]),
      setQuestionStatus: jest.fn(),
    };
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        scopeTitle: 'Все встречи команды',
        asOfDate: '2026-12-14',
        headline: 'Один открытый вопрос.',
        highlights: [
          {
            text: 'Открытый вопрос: Кто согласует SLA?',
            ref: { kind: 'question', id: 'q-plain', meetingId: 'm1' },
          },
        ],
        risks: [],
        nextSteps: [],
        shareText: 'Сводка: Все встречи команды\nОдин открытый вопрос.',
        mode: 'live',
      }),
    } as Response);
    globalThis.fetch = fetcher;

    render(
      <Screen
        context={{
          basePath: '/',
          auth: { role: 'owner' },
          services: liveServices,
          asOfDate: '2026-12-14',
          embedded: true,
        }}
      />,
    );

    await screen.findByText('Кто согласует SLA?');
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    await within(digestRegion).findByText('Один открытый вопрос.');

    await user.click(within(digestRegion).getByRole('link', { name: 'К вопросам' }));
    expect(screen.getByRole('region', { name: 'Вопросы встреч' })).toHaveFocus();

    await user.click(within(digestRegion).getByRole('button', { name: 'Скопировать для чата' }));
    expect(writeText).toHaveBeenCalledWith('Сводка: Все встречи команды\nОдин открытый вопрос.');
    expect(within(digestRegion).getByText('Дайджест скопирован.')).toBeVisible();
  });

  test('при aiParseEnabled={false} и ?ff_aiParse=0 отправляет mode=manual и показывает чистое уведомление без упоминания модели', async () => {
    const user = userEvent.setup();
    const asOfDate = FIXED_AS_OF_DATE;
    const fetcher = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/session') return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
      if (url === '/api/runs') return { ok: true, status: 200, json: async () => ({ meetings: [] }) } as Response;
      if (url === '/api/tasks') return { ok: true, status: 200, json: async () => ({ tasks: [] }) } as Response;
      if (url === '/api/questions') return { ok: true, status: 200, json: async () => ({ questions: [] }) } as Response;
      if (url === '/api/followup/digest' && init?.method === 'POST') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            scopeTitle: 'Все встречи команды',
            asOfDate,
            headline: 'Критичных рисков нет.',
            highlights: [],
            risks: [],
            nextSteps: [],
            shareText: 'Сводка: Все встречи команды\nКритичных рисков нет.',
            mode: 'manual',
          }),
        } as Response;
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });
    globalThis.fetch = fetcher;

    const { unmount } = render(<Screen mode="stand" aiParseEnabled={false} context={{ asOfDate }} />);
    await screen.findByText('Авторазбор отключён — дайджест собирается по данным команды.');
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
    expect(
      within(digestRegion).getByText('Авторазбор отключён — дайджест собирается по данным команды.'),
    ).toBeVisible();
    expect(digestRegion.textContent).not.toMatch(/GigaChat|Europe\/Moscow/i);

    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(await within(digestRegion).findByText('По данным команды')).toBeVisible();
    const firstDigestCall = fetcher.mock.calls.find(([url]) => String(url) === '/api/followup/digest');
    expect(JSON.parse(String(firstDigestCall?.[1]?.body))).toMatchObject({ mode: 'manual' });
    unmount();

    fetcher.mockClear();
    window.history.replaceState({}, '', '/?ff_aiParse=0');
    render(<Screen mode="stand" context={{ asOfDate }} />);
    await screen.findByText('Авторазбор отключён — дайджест собирается по данным команды.');
    const queryDigestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
    expect(
      within(queryDigestRegion).getByText('Авторазбор отключён — дайджест собирается по данным команды.'),
    ).toBeVisible();
    await user.click(within(queryDigestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    await within(queryDigestRegion).findByText('Критичных рисков нет.');
    const secondDigestCall = fetcher.mock.calls.find(([url]) => String(url) === '/api/followup/digest');
    expect(JSON.parse(String(secondDigestCall?.[1]?.body))).toMatchObject({ mode: 'manual' });
  });

  test('смена «Область сводки» сбрасывает ранее собранный дайджест', async () => {
    const user = userEvent.setup();
    render(<Screen />);
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });

    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(within(digestRegion).getByText('По данным команды')).toBeVisible();
    expect(within(digestRegion).getByRole('button', { name: 'Скопировать для чата' })).toBeVisible();
    expect(within(digestRegion).getByRole('button', { name: 'Обновить дайджест' })).toBeVisible();

    await user.click(screen.getByRole('combobox', { name: 'Область сводки' }));
    await user.click(screen.getByRole('option', { name: 'Договор' }));

    expect(within(digestRegion).queryByText('По данным команды')).not.toBeInTheDocument();
    expect(within(digestRegion).queryByRole('button', { name: 'Скопировать для чата' })).not.toBeInTheDocument();
    expect(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' })).toBeVisible();
  });

  test('в деморежиме и песочнице собирает детерминированный дайджест локально с 0 сетевыми вызовами', async () => {
    const user = userEvent.setup();
    const writeText = mockClipboard();
    const fetcher = jest.fn();
    globalThis.fetch = fetcher;

    const { unmount } = render(<Screen />);
    const demoDigest = screen.getByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(demoDigest).getByRole('button', { name: 'Собрать дайджест' }));
    expect(within(demoDigest).getByText('По данным команды')).toBeVisible();
    expect(within(demoDigest).getByText(/просрочено 1/i)).toBeVisible();
    await user.click(within(demoDigest).getByRole('button', { name: 'Скопировать для чата' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Проверить договор'));
    expect(fetcher).not.toHaveBeenCalled();
    unmount();

    const sandboxServices = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Песочница' }]),
      listTasks: jest.fn().mockResolvedValue([
        {
          id: 't-sb',
          meetingId: 'm1',
          title: 'Задача песочницы',
          assignee: 'Анна',
          dueDate: '2026-12-10',
          status: 'todo',
          assignmentState: 'accepted',
        },
      ]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
    };
    render(
      <Screen
        context={{
          basePath: '/',
          services: sandboxServices,
          sandbox: true,
          asOfDate: '2026-12-14',
          embedded: true,
        }}
      />,
    );

    expect(await screen.findByText('Задача песочницы')).toBeVisible();
    const sandboxDigest = screen.getByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(sandboxDigest).getByRole('button', { name: 'Собрать дайджест' }));
    expect(within(sandboxDigest).getByText('По данным команды')).toBeVisible();
    expect(within(sandboxDigest).getByText(/Задача песочницы/)).toBeVisible();
    expect(fetcher).not.toHaveBeenCalled();
  });

  test('встроенный живой режим использует apiBaseUrl, hostSession, navigate и безопасно показывает ошибку и резервный режим', async () => {
    const user = userEvent.setup();
    const navigate = jest.fn();
    const onUnauthorized = jest.fn();
    const liveServices = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([
        {
          id: 't1',
          meetingId: 'm1',
          title: 'Подготовить план',
          assignee: 'Иван',
          dueDate: '2026-12-10',
          status: 'todo',
          assignmentState: 'accepted',
        },
      ]),
      listQuestions: jest.fn().mockResolvedValue([
        {
          id: 'q1',
          meetingId: 'm1',
          text: 'Подтверждён ли бюджет?',
          status: 'open',
          source: { meetingId: 'm1', segmentId: 'seg-1' },
        },
      ]),
      setQuestionStatus: jest.fn(),
    };

    const fetcher = jest
      .fn()
      .mockRejectedValueOnce(new Error('Сеть недоступна'))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          scopeTitle: 'Все встречи команды',
          asOfDate: '2026-12-14',
          headline: 'Сводка собрана по данным команды.',
          highlights: [
            {
              text: 'Открытый вопрос: Подтверждён ли бюджет?',
              ref: { kind: 'question', id: 'q1', meetingId: 'm1' },
            },
          ],
          risks: [
            {
              text: 'Просрочено: Подготовить план — Иван',
              ref: { kind: 'task', id: 't1', meetingId: 'm1' },
            },
          ],
          nextSteps: [],
          shareText: 'Сводка: Все встречи команды (14.12.2026)',
          mode: 'fallback',
          fallbackReason: 'Авторазбор временно недоступен — сводка собрана по данным команды.',
          agentMeta: { model: 'GigaChat-Max', attempts: 1, repairs: 0, durationMs: 120 },
        }),
      } as Response);
    globalThis.fetch = fetcher;

    render(
      <Screen
        context={{
          basePath: '/',
          apiBaseUrl: 'https://replica.readmepls.ru/api',
          auth: { role: 'owner' },
          onUnauthorized,
          navigate,
          services: liveServices,
          asOfDate: '2026-12-14',
          embedded: true,
        }}
      />,
    );

    expect(await screen.findByText('Подготовить план')).toBeVisible();
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });

    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(await within(digestRegion).findByText('Сеть недоступна')).toBeVisible();
    expect(within(digestRegion).getByRole('alert')).toHaveTextContent('Сеть недоступна');
    expect(screen.getByText('Подготовить план')).toBeVisible();

    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(await within(digestRegion).findByText('Резервный режим')).toBeVisible();
    expect(
      within(digestRegion).getByText('Авторазбор временно недоступен — сводка собрана по данным команды.'),
    ).toBeVisible();
    expect(within(digestRegion).queryByText(/GigaChat/i)).not.toBeInTheDocument();

    await user.click(within(digestRegion).getByRole('link', { name: 'К задаче' }));
    expect(navigate).toHaveBeenCalledWith('/board/tasks/t1');
    await user.click(within(digestRegion).getByRole('link', { name: 'К цитате ↗' }));
    expect(navigate).toHaveBeenCalledWith('/sources/m1/segments/seg-1');

    expect(fetcher.mock.calls[0]?.[0]).toBe('https://replica.readmepls.ru/api/followup/digest');
    expect(fetcher.mock.calls.some(([url]) => String(url).endsWith('/session'))).toBe(false);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  test('401 при сборе дайджеста во встроенном режиме вызывает onUnauthorized', async () => {
    const user = userEvent.setup();
    const onUnauthorized = jest.fn();
    const liveServices = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
    };
    const fetcher = jest.fn().mockResolvedValue({ ok: false, status: 401 } as Response);
    globalThis.fetch = fetcher;

    render(
      <Screen
        context={{
          basePath: '/',
          apiBaseUrl: 'https://replica.readmepls.ru/api',
          auth: { role: 'owner' },
          onUnauthorized,
          services: liveServices,
          asOfDate: '2026-12-14',
          embedded: true,
        }}
      />,
    );

    await screen.findByText('Дайджест для отправки');
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1));
    expect(await within(digestRegion).findByText(/Сессия истекла/)).toBeVisible();
    expect(within(digestRegion).getByRole('alert')).toHaveTextContent('Сессия истекла');
    expect(fetcher.mock.calls.some(([url]) => String(url).endsWith('/session'))).toBe(false);
  });

  test('entry.mount пробрасывает context.flags.aiParse в Screen', async () => {
    const entry = await import('../src/entry');
    const container = document.createElement('div');
    document.body.appendChild(container);

    let handle!: { unmount: () => void };
    act(() => {
      handle = entry.mount(container, {
        basePath: '/',
        mode: 'demo',
        embedded: true,
        flags: { aiParse: false },
      });
    });

    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
    expect(
      within(digestRegion).getByText('Авторазбор отключён — дайджест собирается по данным команды.'),
    ).toBeVisible();

    act(() => {
      handle.unmount();
    });
    container.remove();
  });

  test('при ошибке буфера обмена показывает поле ручного копирования без падения', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: jest.fn().mockRejectedValue(new Error('Denied')) },
    });
    render(<Screen />);
    const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    await user.click(within(digestRegion).getByRole('button', { name: 'Скопировать для чата' }));
    expect(
      await within(digestRegion).findByText(
        'Не удалось скопировать автоматически — выделите текст ниже.',
      ),
    ).toBeVisible();
    const textarea = within(digestRegion).getByRole('textbox', {
      name: 'Текст дайджеста для копирования',
    }) as HTMLTextAreaElement;
    expect(textarea.value).toContain('Проверить договор');
  });

  test('повторные ссылки на одну задачу сохраняют оба риска после обновления дайджеста', async () => {
    const user = userEvent.setup();
    const asOfDate = FIXED_AS_OF_DATE;
    globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/session') return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
      if (url === '/api/runs') return { ok: true, status: 200, json: async () => ({ meetings: [{ id: 'm1', title: 'Смета' }] }) } as Response;
      if (url === '/api/tasks') return { ok: true, status: 200, json: async () => ({ tasks: [] }) } as Response;
      if (url === '/api/questions') return { ok: true, status: 200, json: async () => ({ questions: [] }) } as Response;
      if (url === '/api/followup/digest' && init?.method === 'POST') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            scopeTitle: 'Все встречи команды',
            asOfDate,
            headline: 'Повторяющиеся ссылки в группе.',
            risks: [
              { text: 'Риск 1 по задаче', ref: { kind: 'task', id: 't-dup', meetingId: 'm1' } },
              { text: 'Риск 2 по той же задаче', ref: { kind: 'task', id: 't-dup', meetingId: 'm1' } },
              { text: 'Замечание без ссылки 1' },
              { text: 'Замечание без ссылки 2' },
            ],
            nextSteps: [],
            highlights: [],
            shareText: 'Сводка',
            mode: 'live',
          }),
        } as Response;
      }
      throw new Error(`Unexpected fetch: ${url}`);
    });

    render(<Screen mode="stand" context={{ asOfDate }} />);
    const digest = within(await screen.findByRole('region', { name: 'Дайджест для отправки' }));
    for (const name of ['Собрать дайджест', 'Обновить дайджест']) {
      await user.click(digest.getByRole('button', { name }));
      expect(await digest.findByText('Риск 1 по задаче')).toBeVisible();
      expect(digest.getByText('Риск 2 по той же задаче')).toBeVisible();
      expect(digest.getByText('Замечание без ссылки 1')).toBeVisible();
      expect(digest.getByText('Замечание без ссылки 2')).toBeVisible();
      const links = digest.getAllByRole('link', { name: 'К задаче' });
      expect(links).toHaveLength(2);
      for (const link of links) expect(link).toHaveAttribute('href', '/board/tasks/t-dup');
    }
  });

  test('ошибка повторного копирования остаётся видимой, смена области очищает уведомление', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: (ms) => jest.advanceTimersByTime(ms) });
    const writeText = jest
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('Denied'))
      .mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    try {
      render(<Screen />);
      const digestRegion = screen.getByRole('region', { name: 'Дайджест для отправки' });
      fireEvent.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));

      await act(async () => {
        fireEvent.click(within(digestRegion).getByRole('button', { name: 'Скопировать для чата' }));
      });
      expect(within(digestRegion).getByText('Дайджест скопирован.')).toBeVisible();

      // Повторное копирование завершается ошибкой через 1с — старый таймер не должен стереть предупреждение.
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      await act(async () => {
        fireEvent.click(within(digestRegion).getByRole('button', { name: 'Скопировать для чата' }));
      });
      expect(
        within(digestRegion).getByText(
          'Не удалось скопировать автоматически — выделите текст ниже.',
        ),
      ).toBeVisible();
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });
      expect(
        within(digestRegion).getByText(
          'Не удалось скопировать автоматически — выделите текст ниже.',
        ),
      ).toBeVisible();

      await act(async () => {
        fireEvent.click(within(digestRegion).getByRole('button', { name: 'Скопировать для чата' }));
      });
      expect(within(digestRegion).getByText('Дайджест скопирован.')).toBeVisible();
      await user.click(screen.getByRole('combobox', { name: 'Область сводки' }));
      await user.click(screen.getByRole('option', { name: 'Договор' }));
      expect(within(digestRegion).queryByText('Дайджест скопирован.')).not.toBeInTheDocument();
      expect(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' })).toBeVisible();
    } finally {
      jest.useRealTimers();
    }
  });

  test('смена области во время POST /api/followup/digest отменяет запрос через AbortSignal и игнорирует устаревший ответ', async () => {
    const user = userEvent.setup();
    let capturedSignal: AbortSignal | null | undefined;
    let resolveDigestFetch!: (value: Response) => void;
    const liveServices = {
      listMeetings: jest.fn().mockResolvedValue([
        { id: 'm1', title: 'Смета' },
        { id: 'm2', title: 'Договор' },
      ]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
    };
    globalThis.fetch = jest.fn((input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe('https://replica.readmepls.ru/api/followup/digest');
      capturedSignal = init?.signal;
      return new Promise<Response>((resolve) => {
        resolveDigestFetch = resolve;
      });
    });

    render(
      <Screen
        context={{
          basePath: '/',
          apiBaseUrl: 'https://replica.readmepls.ru/api',
          auth: { role: 'owner' },
          services: liveServices,
          asOfDate: FIXED_AS_OF_DATE,
          embedded: true,
        }}
      />,
    );

    const digestRegion = await screen.findByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    await user.click(screen.getByRole('combobox', { name: 'Область сводки' }));
    await user.click(screen.getByRole('option', { name: 'Договор' }));
    expect(capturedSignal?.aborted).toBe(true);

    await act(async () => {
      resolveDigestFetch({
        ok: true,
        status: 200,
        json: async () => ({
          scopeTitle: 'Все встречи команды',
          asOfDate: FIXED_AS_OF_DATE,
          headline: 'Устаревший дайджест всех встреч',
          highlights: [],
          risks: [],
          nextSteps: [],
          shareText: 'Устаревший дайджест всех встреч',
          mode: 'live',
        }),
      } as Response);
    });

    expect(within(digestRegion).queryByText('Устаревший дайджест всех встреч')).not.toBeInTheDocument();
    expect(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' })).toBeVisible();
  });

  test('services.generateDigest используется вместо fetch и связывается с context.signal', async () => {
    const user = userEvent.setup();
    const fetcher = jest.fn();
    globalThis.fetch = fetcher;
    const hostController = new AbortController();
    let receivedSignal: AbortSignal | undefined;
    let resolveDigest!: (value: FollowupDigest) => void;
    const generateDigest = jest.fn(({ signal }: { signal?: AbortSignal }) => {
      receivedSignal = signal;
      return new Promise<FollowupDigest>((resolve) => {
        resolveDigest = resolve;
      });
    });
    const services = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
      generateDigest,
    };

    render(
      <Screen
        context={{
          basePath: '/',
          auth: { role: 'owner' },
          signal: hostController.signal,
          services,
          asOfDate: FIXED_AS_OF_DATE,
          embedded: true,
        }}
      />,
    );

    const digestRegion = await screen.findByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(fetcher).not.toHaveBeenCalled();
    expect(generateDigest).toHaveBeenCalledWith(
      expect.objectContaining({
        meetingId: null,
        asOfDate: FIXED_AS_OF_DATE,
        mode: 'live',
      }),
    );
    expect(receivedSignal?.aborted).toBe(false);

    await act(async () => {
      hostController.abort();
    });
    expect(receivedSignal?.aborted).toBe(true);

    await act(async () => {
      resolveDigest({
        scopeTitle: 'Все встречи команды',
        asOfDate: FIXED_AS_OF_DATE,
        headline: 'Прерванный дайджест',
        highlights: [],
        risks: [],
        nextSteps: [],
        shareText: 'Прерванный дайджест',
        mode: 'live',
      });
    });
    expect(within(digestRegion).queryByText('Прерванный дайджест')).not.toBeInTheDocument();
  });

  test('валидирует ответ host services.generateDigest через parseFollowupDigest и показывает ошибку на битый payload', async () => {
    const user = userEvent.setup();
    const services = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
      generateDigest: jest.fn().mockResolvedValue({ headline: 'broken' } as unknown as FollowupDigest),
    };

    render(
      <Screen
        context={{
          basePath: '/',
          auth: { role: 'owner' },
          services,
          asOfDate: FIXED_AS_OF_DATE,
          embedded: true,
        }}
      />,
    );

    const digestRegion = await screen.findByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(await within(digestRegion).findByRole('alert')).toHaveTextContent(
      'Некорректный ответ /api/followup/digest.',
    );
  });

  test('роль viewer отправляет mode: manual вместо live и не получает 403', async () => {
    const user = userEvent.setup();
    const generateDigest = jest.fn().mockResolvedValue({
      scopeTitle: 'Все встречи команды',
      asOfDate: FIXED_AS_OF_DATE,
      headline: 'Сводка по данным команды.',
      highlights: [],
      risks: [],
      nextSteps: [],
      shareText: 'Сводка по данным команды.',
      mode: 'manual',
    });
    const services = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
      generateDigest,
    };

    render(
      <Screen
        aiParseEnabled={true}
        context={{ basePath: '/', auth: { role: 'viewer' }, services, asOfDate: FIXED_AS_OF_DATE, embedded: true }}
      />,
    );

    const digestRegion = await screen.findByRole('region', { name: 'Дайджест для отправки' });
    await user.click(within(digestRegion).getByRole('button', { name: 'Собрать дайджест' }));
    expect(generateDigest).toHaveBeenCalledWith(expect.objectContaining({ mode: 'manual' }));
    expect(await within(digestRegion).findByText('Сводка по данным команды.')).toBeVisible();
  });

  test('401 при генерации дайджеста вызывает context.onUnauthorized, а двойной клик не шлёт дубль', async () => {
    const onUnauthorized = jest.fn();
    let rejectDigest!: (err: unknown) => void;
    const generateDigest = jest.fn(() => new Promise<FollowupDigest>((_r, rej) => { rejectDigest = rej; }));
    const services = {
      listMeetings: jest.fn().mockResolvedValue([{ id: 'm1', title: 'Планёрка' }]),
      listTasks: jest.fn().mockResolvedValue([]),
      listQuestions: jest.fn().mockResolvedValue([]),
      setQuestionStatus: jest.fn(),
      generateDigest,
    };

    render(
      <Screen
        context={{ basePath: '/', auth: { role: 'owner' }, services, onUnauthorized, asOfDate: FIXED_AS_OF_DATE, embedded: true }}
      />,
    );

    const digestRegion = await screen.findByRole('region', { name: 'Дайджест для отправки' });
    const btn = within(digestRegion).getByRole('button', { name: 'Собрать дайджест' });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(generateDigest).toHaveBeenCalledTimes(1);

    await act(async () => { rejectDigest({ status: 401 }); });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(await within(digestRegion).findByRole('alert')).toHaveTextContent('Сессия истекла');
  });
});
