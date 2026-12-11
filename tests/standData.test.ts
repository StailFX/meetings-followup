import { calendarDate, createStandClient, sourceHref } from '../src/standData';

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
  expect(fetcher.mock.calls.map((call) => call[0])).toEqual([
    '/api/session', '/api/tasks', '/api/questions', '/api/tasks', '/api/questions',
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
