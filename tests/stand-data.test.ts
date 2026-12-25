import {
  DEFAULT_BROJS_API_BASE,
  SESSION_STORAGE_KEY,
  calendarDate,
  createStandClient,
  requestFollowupDigest,
  resolveApiBaseUrl,
  sourceHref,
} from '../src/standData';

const response = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body }) as Response;

test('дата команды меняется на московской полуночи, включая смену года', () => {
  expect(calendarDate(new Date('2026-12-31T20:59:59Z'))).toBe('2026-12-31');
  expect(calendarDate(new Date('2026-12-31T21:00:00Z'))).toBe('2027-01-01');
});
test('ссылка использует только поля записи и кодирует специальные символы', () => {
  const href = sourceHref({ runId: 'run &1', segmentId: 's#3' });
  const url = new URL(href!, 'https://example.test');
  expect(url.pathname).toBe('/');
  expect(url.searchParams.get('runId')).toBe('run &1');
  expect(url.searchParams.get('segmentId')).toBe('s#3');
  expect(sourceHref({ runId: 'r' })).toBeNull();
});
test('сначала сессия; пустые списки допустимы; повторное чтение без новой сессии', async () => {
  let finish!: (value: Response) => void;
  const fetcher = jest.fn().mockImplementation((path: string) => {
    if (path === '/api/session') return new Promise<Response>((resolve) => { finish = resolve; });
    return Promise.resolve(response(path === '/api/tasks' ? { tasks: [] } : { questions: [] }));
  });
  const client = createStandClient(fetcher);
  const loading = client.load();
  expect(fetcher.mock.calls.map((call) => call[0])).toEqual(['/api/session']);
  finish(response({ ok: true }));
  expect(await loading).toMatchObject({ tasks: [], questions: [], meetings: [], timeZone: 'Europe/Moscow' });
  await client.load();
  expect(fetcher.mock.calls.map(([url]) => url).sort()).toEqual([
    '/api/questions', '/api/questions', '/api/session', '/api/tasks', '/api/tasks',
  ]);
  for (const [, options] of fetcher.mock.calls) expect(options).toMatchObject({ credentials: 'same-origin', cache: 'no-store' });
});
test('ошибка сессии блокирует списки и позволяет повторить запрос', async () => {
  const fetcher = jest.fn().mockResolvedValueOnce(response({}, 503))
    .mockResolvedValueOnce(response({ ok: true }))
    .mockResolvedValueOnce(response({ tasks: [] }))
    .mockResolvedValueOnce(response({ questions: [] }));
  const client = createStandClient(fetcher);
  await expect(client.load()).rejects.toThrow('HTTP 503');
  expect(fetcher).toHaveBeenCalledTimes(1);
  await expect(client.load()).resolves.toMatchObject({ tasks: [] });
});
test('ошибка или неверная структура списка не превращаются в пустую сводку', async () => {
  const fetcher = jest.fn().mockResolvedValueOnce(response({ ok: true }))
    .mockResolvedValueOnce(response({ tasks: [] }))
    .mockResolvedValueOnce(response({ wrong: [] }));
  await expect(createStandClient(fetcher).load()).rejects.toThrow('Некорректный ответ /api/questions');
});
test('отмена до завершения сессии не запускает списки', async () => {
  const fetcher = jest.fn().mockResolvedValue(response({ ok: true }));
  const controller = new AbortController();
  controller.abort();
  await expect(createStandClient(fetcher).load(controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test('допускает dueDate: null, пустую строку, отсутствие dueDate и assignee: null в /api/tasks', async () => {
  const fetcher = jest.fn()
    .mockResolvedValueOnce(response({ ok: true }))
    .mockResolvedValueOnce(response({
      tasks: [
        { id: 't1', meetingId: 'm1', title: 'Без срока null', assignee: null, dueDate: null, status: 'todo', assignmentState: 'accepted' },
        { id: 't2', meetingId: 'm1', title: 'Без срока empty', assignee: 'Анна', dueDate: '', status: 'todo', assignmentState: 'accepted' },
        { id: 't3', meetingId: 'm1', title: 'Без срока omitted', status: 'in_progress', assignmentState: 'accepted' },
      ],
    }))
    .mockResolvedValueOnce(response({ questions: [] }));

  const data = await createStandClient(fetcher).load();
  expect(data.tasks.map((t) => t.id)).toEqual(['t1', 't2', 't3']);
  expect(data.tasks[0].dueDate).toBeNull();
});

test('resolveApiBaseUrl выбирает replica.readmepls.ru на BroJS-хостах, /api локально и отклоняет небезопасные URL', () => {
  expect(resolveApiBaseUrl(undefined, 'ift-1.brojs.ru')).toBe(DEFAULT_BROJS_API_BASE);
  expect(resolveApiBaseUrl(undefined, 'static.brojs.ru')).toBe(DEFAULT_BROJS_API_BASE);
  expect(resolveApiBaseUrl(undefined, 'replica.readmepls.ru')).toBe('/api');
  expect(resolveApiBaseUrl(undefined, 'localhost')).toBe('/api');
  expect(resolveApiBaseUrl('https://custom.example/api/', 'localhost')).toBe('https://custom.example/api');
  expect(resolveApiBaseUrl('javascript:alert(1)', 'localhost')).toBe('/api');
  expect(resolveApiBaseUrl('//evil.example/api', 'ift-1.brojs.ru')).toBe(DEFAULT_BROJS_API_BASE);
  expect(resolveApiBaseUrl('https://custom.example/api/../secret', 'localhost')).toBe('/api');
  expect(resolveApiBaseUrl('/api\r\nX-Injected: 1', 'localhost')).toBe('/api');
  expect(resolveApiBaseUrl('https://user:pass@custom.example/api', 'localhost')).toBe('/api');
});

test('кросс-доменный API сохраняет sessionToken, шлёт X-Replica-Session и credentials: include', async () => {
  const fetcher = jest.fn().mockImplementation((url: string) => {
    if (url.endsWith('/session')) return Promise.resolve(response({ ok: true, sessionToken: 'tok-xyz' }));
    if (url.endsWith('/tasks')) return Promise.resolve(response({ tasks: [] }));
    if (url.endsWith('/questions')) return Promise.resolve(response({ questions: [] }));
    if (url.endsWith('/runs')) return Promise.resolve(response({ meetings: [{ id: 'm1', title: 'Планёрка' }] }));
    return Promise.resolve(response({ id: 'q1', meetingId: 'm1', text: 'Q', status: 'closed', revision: 2 }));
  });

  const client = createStandClient({ fetcher, apiBaseUrl: DEFAULT_BROJS_API_BASE, includeRuns: true });
  const data = await client.load();
  expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe('tok-xyz');
  expect(data.meetings).toEqual([{ id: 'm1', title: 'Планёрка' }]);

  const updated = await client.setQuestionStatus({
    questionId: 'q1',
    expectedRevision: 1,
    requestId: 'req-1',
    status: 'closed',
  });
  expect(updated.status).toBe('closed');
  expect(updated.revision).toBe(2);

  for (const [, init] of fetcher.mock.calls) {
    expect(init).toMatchObject({ credentials: 'include', cache: 'no-store' });
  }
  const postCall = fetcher.mock.calls.find(([url]) => String(url).endsWith('/questions/q1'));
  expect(postCall?.[1]).toMatchObject({
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-Replica-Session': 'tok-xyz',
      'Content-Type': 'application/json',
    },
  });
  expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
    requestId: 'req-1',
    expectedRevision: 1,
    status: 'closed',
  });
});

test('sourceHref предпочитает source { meetingId, segmentId } и поддерживает BroJS standalone', () => {
  expect(
    sourceHref(
      { source: { meetingId: 'm1', segmentId: 's2' }, runId: 'r1', segmentId: 's2' },
      { standaloneBrojs: false },
    ),
  ).toBe('/sources/m1/segments/s2');
  expect(
    sourceHref(
      { source: { meetingId: 'm1', segmentId: 's2' } },
      { standaloneBrojs: true },
    ),
  ).toBe('/meetings-intake#/sources/m1/segments/s2');
});

test('если sessionStorage недоступен, sessionToken хранится в памяти клиента', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceeded');
  });
  const fetcher = jest.fn().mockImplementation((url: string) => {
    if (url.endsWith('/session')) return Promise.resolve(response({ ok: true, sessionToken: 'mem-tok' }));
    if (url.endsWith('/tasks')) return Promise.resolve(response({ tasks: [] }));
    return Promise.resolve(response({ questions: [] }));
  });
  const client = createStandClient(fetcher, { apiBaseUrl: DEFAULT_BROJS_API_BASE });
  await client.load();
  const tasksCall = fetcher.mock.calls.find(([url]) => String(url).endsWith('/tasks'));
  expect(tasksCall?.[1]).toMatchObject({
    credentials: 'include',
    headers: { 'X-Replica-Session': 'mem-tok' },
  });
});

test('если sessionStorage недоступен, 401 очищает memorySessionToken перед повторным запросом /session', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceeded');
  });
  let expireOnce = false;
  const fetcher = jest.fn().mockImplementation((url: string) => {
    if (url.endsWith('/session')) {
      return Promise.resolve(response({ ok: true, sessionToken: expireOnce ? 'mem-tok-2' : 'mem-tok-1' }));
    }
    if (expireOnce) {
      expireOnce = false;
      return Promise.resolve(response({}, 401));
    }
    return Promise.resolve(response({ tasks: [], questions: [] }));
  });
  const client = createStandClient(fetcher, { apiBaseUrl: DEFAULT_BROJS_API_BASE });
  await client.listTasks();
  expireOnce = true;
  await expect(client.listTasks()).rejects.toThrow('Сессия истекла');
  fetcher.mockClear();

  await client.listTasks();
  const sessionCall = fetcher.mock.calls.find(([url]) => String(url).endsWith('/session'));
  expect(sessionCall?.[1]?.headers).toBeUndefined();
});

test.each(['/runs', '/tasks', '/questions'])('401 на %s передаётся хосту без создания сессии', async (path) => {
  const onUnauthorized = jest.fn();
  const fetcher = jest.fn(async (url: RequestInfo | URL) =>
    String(url).endsWith(path) ? response({}, 401) : response({ tasks: [], questions: [], runs: [] }),
  );
  const client = createStandClient({ fetcher, hostSession: true, onUnauthorized });
  await expect(client.load()).rejects.toThrow('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls.some(([url]) => String(url).endsWith('/session'))).toBe(false);
});

test('requestFollowupDigest отправляет POST /followup/digest с сессией и credentials и обрабатывает 401', async () => {
  const digestResponse = {
    scopeTitle: 'Все встречи команды',
    asOfDate: '2026-12-14',
    headline: 'На 14.12.2026: просрочено 1.',
    highlights: [{ text: 'Вопрос: Утверждён ли бюджет?', ref: { kind: 'question', id: 'q1', meetingId: 'm1' } }],
    risks: [{ text: 'Просрочено: Смета', ref: { kind: 'task', id: 't1', meetingId: 'm1' } }],
    nextSteps: [{ text: 'Ближайший срок: Релиз', ref: null }],
    shareText: 'Сводка: Все встречи команды (14.12.2026)\nНа 14.12.2026: просрочено 1.',
    mode: 'live',
  };
  const fetcher = jest.fn().mockImplementation((url: string) => {
    if (url.endsWith('/session')) return Promise.resolve(response({ ok: true, sessionToken: 'tok-digest' }));
    return Promise.resolve(response(digestResponse));
  });

  const digest = await requestFollowupDigest({
    fetcher,
    apiBaseUrl: DEFAULT_BROJS_API_BASE,
    meetingId: null,
    asOfDate: '2026-12-14',
    mode: 'live',
  });

  expect(digest).toEqual(digestResponse);
  const postCall = fetcher.mock.calls.find(([url]) => String(url).endsWith('/followup/digest'));
  expect(postCall?.[0]).toBe(`${DEFAULT_BROJS_API_BASE}/followup/digest`);
  expect(postCall?.[1]).toMatchObject({
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      'X-Replica-Session': 'tok-digest',
      'Content-Type': 'application/json',
    },
  });
  expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
    meetingId: null,
    asOfDate: '2026-12-14',
    mode: 'live',
  });

  const onUnauthorized = jest.fn();
  const unauthorizedFetcher = jest.fn().mockResolvedValue(response({}, 401));
  await expect(
    requestFollowupDigest({
      fetcher: unauthorizedFetcher,
      hostSession: true,
      onUnauthorized,
      meetingId: 'm1',
      asOfDate: '2026-12-14',
      mode: 'manual',
    }),
  ).rejects.toThrow('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
  expect(unauthorizedFetcher.mock.calls.map(([url]) => url)).toEqual(['/api/followup/digest']);
});

test('requestFollowupDigest отклоняет некорректный формат ответа', async () => {
  const fetcher = jest.fn().mockResolvedValue(response({ headline: 'Без списков' }));
  await expect(
    requestFollowupDigest({
      fetcher,
      hostSession: true,
      meetingId: null,
      asOfDate: '2026-12-14',
      mode: 'live',
    }),
  ).rejects.toThrow('Некорректный ответ /api/followup/digest');
});

test('очистка токена в sessionStorage сбрасывает memorySessionToken и прекращает отправку X-Replica-Session', async () => {
  const fetcher = jest.fn().mockImplementation((url: string) => {
    if (url.endsWith('/session')) return Promise.resolve(response({ ok: true, sessionToken: 'tok-live' }));
    if (url.endsWith('/tasks')) return Promise.resolve(response({ tasks: [] }));
    return Promise.resolve(response({ questions: [] }));
  });

  const client = createStandClient({ fetcher, apiBaseUrl: DEFAULT_BROJS_API_BASE });
  await client.listTasks();
  const firstTasksCall = fetcher.mock.calls.find(([url]) => String(url).endsWith('/tasks'));
  expect(firstTasksCall?.[1]?.headers).toEqual({ 'X-Replica-Session': 'tok-live' });

  sessionStorage.removeItem(SESSION_STORAGE_KEY);
  fetcher.mockClear();

  await client.listTasks();
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher.mock.calls[0]?.[1]?.headers).toBeUndefined();
});

test('unauthorized-защёлка сбрасывается после новой валидной сессии и снова уведомляет при повторном 401', async () => {
  const onUnauthorized = jest.fn();
  let failWith401 = true;
  const fetcher = jest.fn(async (url: RequestInfo | URL) => {
    if (String(url).endsWith('/session')) {
      return response({ ok: true, sessionToken: failWith401 ? 'tok-1' : 'tok-2' });
    }
    if (failWith401) return response({}, 401);
    return response({ tasks: [], questions: [], meetings: [] });
  });

  const client = createStandClient({ fetcher, hostSession: true, onUnauthorized });
  await expect(client.load()).rejects.toThrow('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(1);

  // Восстановление сессии и успешная загрузка сбрасывают защёлку
  failWith401 = false;
  await expect(client.load()).resolves.toMatchObject({ tasks: [], questions: [] });

  // Повторное истечение сессии снова уведомляет хост
  failWith401 = true;
  await expect(client.load()).rejects.toThrow('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(2);
});

test('requestFollowupDigest валидирует agentMeta и отбрасывает некорректные поля', async () => {
  const baseDigest = {
    scopeTitle: 'Все встречи команды',
    asOfDate: '2026-12-14',
    headline: 'Сводка готова.',
    highlights: [],
    risks: [],
    nextSteps: [],
    shareText: 'Сводка готова.',
    mode: 'live' as const,
  };

  const validMeta = {
    model: 'GigaChat-Max',
    attempts: 1,
    repairs: 0,
    durationMs: 250,
    tokens: { prompt: 100, completion: 50, total: 150 },
  };
  const withValid = await requestFollowupDigest({
    fetcher: jest.fn().mockResolvedValue(response({ ...baseDigest, agentMeta: validMeta })),
    hostSession: true,
    meetingId: null,
    asOfDate: '2026-12-14',
    mode: 'live',
  });
  expect(withValid.agentMeta).toEqual(validMeta);

  const withMalformed = await requestFollowupDigest({
    fetcher: jest.fn().mockResolvedValue(
      response({
        ...baseDigest,
        agentMeta: { attempts: 'bad', repairs: 0, durationMs: NaN },
      }),
    ),
    hostSession: true,
    meetingId: null,
    asOfDate: '2026-12-14',
    mode: 'live',
  });
  expect(withMalformed.agentMeta).toBeUndefined();
});

test('ensureSession в командном режиме с authenticated: false уведомляет onUnauthorized и не шлёт /tasks', async () => {
  const onUnauthorized = jest.fn();
  const fetcher = jest.fn().mockResolvedValue(
    response({ ok: true, mode: 'team', authenticated: false }),
  );
  const client = createStandClient({ fetcher, onUnauthorized });

  await expect(client.load()).rejects.toThrow('Сессия истекла');
  expect(onUnauthorized).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenCalledWith('/api/session', expect.anything());
});
