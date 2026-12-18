import {
  appHref,
  sourcePath,
  type DigestBullet,
  type DigestRef,
  type FollowupDigest,
  type MeetingSummary,
  type Question,
  type QuestionStatus,
  type SourceRef,
  type Task,
} from './followup';

// Общий пояс команды на пилоте. Не зависит от настроек компьютера пользователя.
export const TEAM_TIME_ZONE = 'Europe/Moscow';
export const DEFAULT_BROJS_API_BASE = 'https://replica.readmepls.ru/api';
export const SESSION_STORAGE_KEY = 'replica.session.token.v1';

const BROJS_HOSTS = new Set(['ift-1.brojs.ru', 'static.brojs.ru']);

export type FollowupData = {
  tasks: Task[];
  questions: Question[];
  meetings: MeetingSummary[];
  usedRunsCount: number;
  asOfDate: string;
  timeZone: string;
};

export type SourceLinkRecord = {
  source?: SourceRef | null;
  meetingId?: string;
  runId?: string | null;
  segmentId?: string | null;
};

export type StandClientOptions = {
  fetcher?: typeof fetch;
  apiBaseUrl?: string;
  includeRuns?: boolean;
  hostSession?: boolean;
  onUnauthorized?: () => void;
};

export type SetQuestionStatusCommand = {
  questionId: string;
  expectedRevision: number;
  requestId: string;
  status: QuestionStatus;
  answer?: string;
};

export type RequestFollowupDigestParams = {
  meetingId: string | null;
  asOfDate: string;
  mode: 'live' | 'manual';
  signal?: AbortSignal;
};

export type RequestFollowupDigestOptions = StandClientOptions & RequestFollowupDigestParams;

function readStoredToken(): string | null {
  try {
    return typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem(SESSION_STORAGE_KEY)
      : null;
  } catch {
    return null;
  }
}

function writeStoredToken(token: string): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_STORAGE_KEY, token);
    }
  } catch {
    // Fallback token is kept in client memory.
  }
}

export function isBrojsHost(hostname?: string): boolean {
  const host = hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  return BROJS_HOSTS.has(host);
}

export function resolveApiBaseUrl(apiBaseUrl?: string, hostname?: string): string {
  if (apiBaseUrl && apiBaseUrl.trim().length > 0) {
    return apiBaseUrl.trim().replace(/\/+$/, '');
  }
  return isBrojsHost(hostname) ? DEFAULT_BROJS_API_BASE : '/api';
}

function isCrossOrigin(apiBase: string): boolean {
  if (!/^https?:\/\//i.test(apiBase)) return false;
  if (typeof window === 'undefined' || !window.location?.origin) return true;
  try {
    return new URL(apiBase, window.location.href).origin !== window.location.origin;
  } catch {
    return true;
  }
}

export function calendarDate(now: Date, timeZone = TEAM_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((value) => value.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function resolveSourceRef(record: SourceLinkRecord): SourceRef | null {
  if (record.source && record.source.meetingId && record.source.segmentId) {
    return record.source;
  }
  if (record.meetingId && record.segmentId && !record.runId) {
    return { meetingId: record.meetingId, segmentId: record.segmentId };
  }
  return null;
}

export function sourceHref(
  record: SourceLinkRecord,
  options?: { basePath?: string; standaloneBrojs?: boolean },
): string | null {
  const ref = resolveSourceRef(record);
  if (ref) {
    const route = sourcePath(ref);
    const standalone = options?.standaloneBrojs ?? isBrojsHost();
    if (standalone) {
      return `/meetings-intake#${route}`;
    }
    return appHref(options?.basePath, route);
  }
  if (record.runId && record.segmentId) {
    return `/?${new URLSearchParams({ runId: record.runId, segmentId: record.segmentId })}`;
  }
  return null;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'string';
}

function isOptionalSource(value: unknown): boolean {
  return value === undefined
    || value === null
    || (object(value) && typeof value.meetingId === 'string' && typeof value.segmentId === 'string');
}

function isTaskRecord(item: unknown): item is Task {
  return object(item)
    && ['id', 'meetingId', 'title', 'status'].every((field) => typeof item[field] === 'string')
    && ['assignee', 'assigneeUserId', 'dueDate', 'rejectionReason', 'assignmentState', 'runId', 'segmentId', 'meetingTitle'].every(
      (field) => isNullableString(item[field]),
    )
    && (item.archived === undefined || typeof item.archived === 'boolean')
    && (item.revision === undefined || typeof item.revision === 'number')
    && isOptionalSource(item.source);
}

function isQuestionRecord(item: unknown): item is Question {
  return object(item)
    && ['id', 'meetingId', 'text', 'status'].every((field) => typeof item[field] === 'string')
    && ['runId', 'segmentId', 'meetingTitle', 'answer', 'closedAt', 'closedBy'].every((field) => isNullableString(item[field]))
    && (item.revision === undefined || typeof item.revision === 'number')
    && isOptionalSource(item.source);
}

function isDigestRef(value: unknown): value is DigestRef {
  return object(value)
    && (value.kind === 'task' || value.kind === 'question')
    && typeof value.id === 'string'
    && typeof value.meetingId === 'string';
}

function isDigestBullet(value: unknown): value is DigestBullet {
  return object(value)
    && typeof value.text === 'string'
    && (value.ref === undefined || value.ref === null || isDigestRef(value.ref));
}

function isDigestMode(value: unknown): value is FollowupDigest['mode'] {
  return value === 'live' || value === 'manual' || value === 'fallback';
}

function parseFollowupDigest(payload: unknown): FollowupDigest {
  if (
    !object(payload)
    || typeof payload.scopeTitle !== 'string'
    || typeof payload.asOfDate !== 'string'
    || typeof payload.headline !== 'string'
    || typeof payload.shareText !== 'string'
    || !isDigestMode(payload.mode)
    || !Array.isArray(payload.highlights)
    || !Array.isArray(payload.risks)
    || !Array.isArray(payload.nextSteps)
    || !payload.highlights.every(isDigestBullet)
    || !payload.risks.every(isDigestBullet)
    || !payload.nextSteps.every(isDigestBullet)
  ) {
    throw new Error('Некорректный ответ /api/followup/digest.');
  }

  return {
    scopeTitle: payload.scopeTitle,
    asOfDate: payload.asOfDate,
    headline: payload.headline,
    highlights: payload.highlights,
    risks: payload.risks,
    nextSteps: payload.nextSteps,
    shareText: payload.shareText,
    mode: payload.mode,
    ...(typeof payload.fallbackReason === 'string'
      ? { fallbackReason: payload.fallbackReason }
      : {}),
    ...(typeof payload.savedAt === 'string'
      ? { savedAt: payload.savedAt }
      : {}),
    ...(object(payload.agentMeta)
      ? { agentMeta: payload.agentMeta as FollowupDigest['agentMeta'] }
      : {}),
  };
}

function parseList<T>(
  payload: unknown,
  key: 'tasks' | 'questions',
  guard: (item: unknown) => item is T,
): T[] {
  if (!object(payload) || !Array.isArray(payload[key])) {
    throw new Error(`Некорректный ответ /api/${key}.`);
  }
  const values = payload[key] as unknown[];
  if (!values.every(guard)) {
    throw new Error(`Некорректные записи /api/${key}.`);
  }
  return values;
}

type ParsedRunsPayload = {
  meetings: MeetingSummary[];
  usedRunsCount: number;
};

function parseRunsPayload(payload: unknown): ParsedRunsPayload {
  if (!object(payload)) return { meetings: [], usedRunsCount: 0 };
  const meetings: MeetingSummary[] = [];
  if (Array.isArray(payload.meetings)) {
    for (const item of payload.meetings) {
      if (object(item) && typeof item.id === 'string' && typeof item.title === 'string') {
        meetings.push({ id: item.id, title: item.title });
      }
    }
  }
  const usedRunsCount = Array.isArray(payload.runs)
    ? payload.runs.length
    : Array.isArray(payload.meetings)
      ? meetings.length
      : 0;
  return { meetings, usedRunsCount };
}

// Один клиент на смонтированный экран: обновления не создают новую сессию.
export function createStandClient(
  fetcherOrOptions?: typeof fetch | StandClientOptions,
  maybeOptions?: Omit<StandClientOptions, 'fetcher'>,
) {
  const positionalFetcher = typeof fetcherOrOptions === 'function';
  const options: StandClientOptions = positionalFetcher
    ? { fetcher: fetcherOrOptions, ...maybeOptions }
    : (fetcherOrOptions ?? {});
  const fetcher: typeof fetch = options.fetcher ?? ((...args) => fetch(...args));
  const apiBase = resolveApiBaseUrl(options.apiBaseUrl);
  const crossOrigin = isCrossOrigin(apiBase);
  const includeRuns = options.includeRuns ?? !positionalFetcher;

  class SessionExpired extends Error {}
  let unauthorized = false;
  let session: Promise<void> | undefined;
  let memorySessionToken: string | null = null;

  function getSessionToken(): string | null {
    const stored = readStoredToken();
    if (stored) {
      memorySessionToken = stored;
      return stored;
    }
    return memorySessionToken;
  }

  function saveSessionToken(token: string): void {
    memorySessionToken = token;
    writeStoredToken(token);
  }

  async function request(
    subpath: string,
    params: { signal?: AbortSignal; body?: object } = {},
  ): Promise<unknown> {
    const url = `${apiBase}${subpath}`;
    const token = getSessionToken();
    const headers: Record<string, string> = {};
    if (token) headers['X-Replica-Session'] = token;
    if (params.body !== undefined) headers['Content-Type'] = 'application/json';

    const init: RequestInit = {
      credentials: crossOrigin ? 'include' : 'same-origin',
      cache: 'no-store',
      signal: params.signal,
    };
    if (Object.keys(headers).length > 0) init.headers = headers;
    if (params.body !== undefined) {
      init.method = 'POST';
      init.body = JSON.stringify(params.body);
    }

    const response = await fetcher(url, init);
    if (response.status === 401) {
      if (!unauthorized && !params.signal?.aborted) {
        unauthorized = true;
        options.onUnauthorized?.();
      }
      throw new SessionExpired('Сессия истекла. Войдите снова.');
    }
    if (!response.ok) {
      let detail = '';
      try {
        const errPayload = await response.json();
        if (object(errPayload) && typeof errPayload.detail === 'string') {
          detail = errPayload.detail;
        }
      } catch {
        // Ignore non-JSON error body.
      }
      throw new Error(
        detail
          ? `${detail} (HTTP ${response.status})`
          : `Не удалось загрузить ${url} (HTTP ${response.status}).`,
      );
    }
    try {
      return await response.json();
    } catch {
      throw new Error(`Сервер вернул не JSON для ${url}. Проверьте настройку /api.`);
    }
  }

  function ensureSession() {
    if (options.hostSession) return Promise.resolve();
    if (!session) {
      session = request('/session')
        .then((value) => {
          if (!object(value) || value.ok !== true) {
            throw new Error('Не удалось создать сессию.');
          }
          if (typeof value.sessionToken === 'string' && value.sessionToken.length > 0) {
            saveSessionToken(value.sessionToken);
          }
        })
        .catch((error: unknown) => {
          session = undefined;
          throw error;
        });
    }
    return session;
  }

  async function loadRunsInfo(signal?: AbortSignal): Promise<ParsedRunsPayload> {
    try {
      const payload = await request('/runs', { signal });
      return parseRunsPayload(payload);
    } catch (error: unknown) {
      if (error instanceof SessionExpired || signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
        throw error;
      }
      return { meetings: [], usedRunsCount: 0 };
    }
  }

  return {
    apiBase,
    async load(signal?: AbortSignal): Promise<FollowupData> {
      await ensureSession();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const [taskPayload, questionPayload, runsInfo] = await Promise.all([
        request('/tasks', { signal }),
        request('/questions', { signal }),
        includeRuns
          ? loadRunsInfo(signal)
          : Promise.resolve<ParsedRunsPayload>({ meetings: [], usedRunsCount: 0 }),
      ]);
      const tasks = parseList<Task>(taskPayload, 'tasks', isTaskRecord);
      const questions = parseList<Question>(questionPayload, 'questions', isQuestionRecord);
      const meetingMap = new Map<string, string>();
      for (const meeting of runsInfo.meetings) {
        meetingMap.set(meeting.id, meeting.title);
      }
      for (const item of [...tasks, ...questions]) {
        if (!meetingMap.has(item.meetingId)) {
          meetingMap.set(item.meetingId, item.meetingTitle || item.meetingId);
        }
      }
      const meetings = Array.from(meetingMap, ([id, title]) => ({ id, title }))
        .sort((a, b) => a.id.localeCompare(b.id));
      return {
        tasks,
        questions,
        meetings,
        usedRunsCount: runsInfo.usedRunsCount,
        asOfDate: calendarDate(new Date()),
        timeZone: TEAM_TIME_ZONE,
      };
    },
    async listMeetings(signal?: AbortSignal): Promise<MeetingSummary[]> {
      await ensureSession();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const { meetings } = await loadRunsInfo(signal);
      return meetings;
    },
    async listTasks(signal?: AbortSignal): Promise<Task[]> {
      await ensureSession();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const payload = await request('/tasks', { signal });
      return parseList<Task>(payload, 'tasks', isTaskRecord);
    },
    async listQuestions(signal?: AbortSignal): Promise<Question[]> {
      await ensureSession();
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const payload = await request('/questions', { signal });
      return parseList<Question>(payload, 'questions', isQuestionRecord);
    },
    async setQuestionStatus(command: SetQuestionStatusCommand): Promise<Question> {
      await ensureSession();
      const payload = await request(`/questions/${encodeURIComponent(command.questionId)}`, {
        body: {
          requestId: command.requestId,
          expectedRevision: command.expectedRevision,
          status: command.status,
          ...(command.answer ? { answer: command.answer } : {}),
        },
      });
      if (!isQuestionRecord(payload)) {
        throw new Error('Некорректный ответ /api/questions.');
      }
      return payload;
    },
    async generateDigest(params: RequestFollowupDigestParams): Promise<FollowupDigest> {
      await ensureSession();
      if (params.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const payload = await request('/followup/digest', {
        signal: params.signal,
        body: {
          meetingId: params.meetingId,
          asOfDate: params.asOfDate,
          mode: params.mode,
        },
      });
      return parseFollowupDigest(payload);
    },
  };
}

/** Запрашивает дайджест у POST /api/followup/digest с общей логикой сессии и 401. */
export async function requestFollowupDigest(
  options: RequestFollowupDigestOptions,
): Promise<FollowupDigest> {
  const client = createStandClient({
    fetcher: options.fetcher,
    apiBaseUrl: options.apiBaseUrl,
    hostSession: options.hostSession,
    onUnauthorized: options.onUnauthorized,
  });
  return client.generateDigest({
    meetingId: options.meetingId,
    asOfDate: options.asOfDate,
    mode: options.mode,
    signal: options.signal,
  });
}
