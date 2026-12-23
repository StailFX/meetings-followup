import type { FollowupDigest, MeetingSummary, Question, Task } from '../model/types';
import { postFollowupDigest } from './digestClient';
import {
  isQuestionRecord,
  isTaskRecord,
  mergeStandMeetings,
  parseList,
  parseRunsPayload,
} from './parsers';
import { createSessionTransport, SessionExpired } from './sessionClient';
import { calendarDate } from './sourceLinks';
import {
  TEAM_TIME_ZONE,
  type FollowupData,
  type ParsedRunsPayload,
  type RequestFollowupDigestParams,
  type SetQuestionStatusCommand,
  type StandClientOptions,
} from './types';

const EMPTY_RUNS: ParsedRunsPayload = { meetings: [], usedRunsCount: 0 };

// Один клиент на смонтированный экран: обновления не создают новую сессию.
export function createStandClient(
  fetcherOrOptions?: typeof fetch | StandClientOptions,
  maybeOptions?: Omit<StandClientOptions, 'fetcher'>,
) {
  const positionalFetcher = typeof fetcherOrOptions === 'function';
  const options: StandClientOptions = positionalFetcher
    ? { fetcher: fetcherOrOptions, ...maybeOptions }
    : (fetcherOrOptions ?? {});
  const includeRuns = options.includeRuns ?? !positionalFetcher;
  const transport = createSessionTransport(options);
  const { apiBase, request, ensureSession, resetUnauthorized, resetSession } = transport;

  async function withSession<T>(signal: AbortSignal | undefined, fn: () => Promise<T>): Promise<T> {
    await ensureSession();
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const result = await fn();
    resetUnauthorized();
    return result;
  }

  async function loadRunsInfo(signal?: AbortSignal): Promise<ParsedRunsPayload> {
    try {
      return parseRunsPayload(await request('/runs', { signal }));
    } catch (error: unknown) {
      if (error instanceof SessionExpired || signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
        throw error;
      }
      return EMPTY_RUNS;
    }
  }

  return {
    apiBase,
    load: (signal?: AbortSignal): Promise<FollowupData> =>
      withSession(signal, async () => {
        const [taskPayload, questionPayload, runsInfo] = await Promise.all([
          request('/tasks', { signal }),
          request('/questions', { signal }),
          includeRuns ? loadRunsInfo(signal) : Promise.resolve(EMPTY_RUNS),
        ]);
        const tasks = parseList<Task>(taskPayload, 'tasks', isTaskRecord);
        const questions = parseList<Question>(questionPayload, 'questions', isQuestionRecord);
        return {
          tasks,
          questions,
          meetings: mergeStandMeetings(runsInfo.meetings, tasks, questions),
          usedRunsCount: runsInfo.usedRunsCount,
          asOfDate: calendarDate(new Date()),
          timeZone: TEAM_TIME_ZONE,
        };
      }),
    listMeetings: (signal?: AbortSignal): Promise<MeetingSummary[]> =>
      withSession(signal, async () => (await loadRunsInfo(signal)).meetings),
    listTasks: (signal?: AbortSignal): Promise<Task[]> =>
      withSession(signal, async () => parseList<Task>(await request('/tasks', { signal }), 'tasks', isTaskRecord)),
    listQuestions: (signal?: AbortSignal): Promise<Question[]> =>
      withSession(signal, async () => parseList<Question>(await request('/questions', { signal }), 'questions', isQuestionRecord)),
    setQuestionStatus: (cmd: SetQuestionStatusCommand): Promise<Question> =>
      withSession(undefined, async () => {
        const body = { requestId: cmd.requestId, expectedRevision: cmd.expectedRevision, status: cmd.status, ...(cmd.answer ? { answer: cmd.answer } : {}) };
        const payload = await request(`/questions/${encodeURIComponent(cmd.questionId)}`, { body });
        if (!isQuestionRecord(payload)) throw new Error('Некорректный ответ /api/questions.');
        return payload;
      }),
    generateDigest: (params: RequestFollowupDigestParams): Promise<FollowupDigest> =>
      postFollowupDigest(transport, params),
    resetSession,
  };
}
