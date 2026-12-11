import type { Task, Question } from './followup';

// Общий пояс команды на пилоте. Не зависит от настроек компьютера пользователя.
export const TEAM_TIME_ZONE = 'Europe/Moscow';
export type FollowupData = {
  tasks: Task[];
  questions: Question[];
  meetings: { id: string; title: string }[];
  asOfDate: string;
  timeZone: string;
};

export function calendarDate(now: Date, timeZone = TEAM_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((value) => value.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function sourceHref(record: { runId?: string; segmentId?: string }): string | null {
  if (!record.runId || !record.segmentId) return null;
  return `/?${new URLSearchParams({ runId: record.runId, segmentId: record.segmentId })}`;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function records<T>(payload: unknown, key: string, required: string[]): T[] {
  if (!object(payload) || !Array.isArray(payload[key])) {
    throw new Error(`Некорректный ответ /api/${key}.`);
  }
  const values = payload[key] as unknown[];
  if (!values.every((item) => object(item)
    && required.every((field) => typeof item[field] === 'string')
    && ['runId', 'segmentId'].every((field) => item[field] === undefined || typeof item[field] === 'string'))) {
    throw new Error(`Некорректные записи /api/${key}.`);
  }
  return values as T[];
}

// Один клиент на смонтированный экран: обновления не создают новую сессию.
export function createStandClient(fetcher: typeof fetch = (...args) => fetch(...args)) {
  let session: Promise<void> | undefined;
  async function get(path: string, signal?: AbortSignal): Promise<unknown> {
    const response = await fetcher(path, { credentials: 'same-origin', cache: 'no-store', signal });
    if (!response.ok) throw new Error(`Не удалось загрузить ${path} (HTTP ${response.status}).`);
    try { return await response.json(); }
    catch { throw new Error(`Сервер вернул не JSON для ${path}. Проверьте настройку /api.`); }
  }
  function ensureSession() {
    if (!session) {
      session = get('/api/session').then((value) => {
        if (!object(value) || value.ok !== true) throw new Error('Не удалось создать сессию.');
      }).catch((error: unknown) => { session = undefined; throw error; });
    }
    return session;
  }
  return {
    async load(signal?: AbortSignal): Promise<FollowupData> {
      await ensureSession();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const [taskPayload, questionPayload] = await Promise.all([
        get('/api/tasks', signal), get('/api/questions', signal),
      ]);
      const tasks = records<Task>(taskPayload, 'tasks', [
        'id', 'meetingId', 'title', 'assignee', 'dueDate', 'status', 'assignmentState',
      ]);
      const questions = records<Question>(questionPayload, 'questions', ['id', 'meetingId', 'text', 'status']);
      const ids = [...new Set([...tasks, ...questions].map((item) => item.meetingId))].sort();
      return {
        tasks, questions, meetings: ids.map((id) => ({ id, title: id })),
        asOfDate: calendarDate(new Date()), timeZone: TEAM_TIME_ZONE,
      };
    },
  };
}
