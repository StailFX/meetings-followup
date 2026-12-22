import type { FollowupDigest, MeetingSummary, Question, Task } from '../domain/types';
import { parseFollowupDigest } from './digestParser';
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
  type RequestFollowupDigestOptions,
  type RequestFollowupDigestParams,
  type SetQuestionStatusCommand,
  type StandClientOptions,
} from './types';

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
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
  const includeRuns = options.includeRuns ?? !positionalFetcher;
  const { apiBase, request, ensureSession, resetUnauthorized, resetSession } =
    createSessionTransport(options);

  async function loadRunsInfo(signal?: AbortSignal): Promise<ParsedRunsPayload> {
    try {
      return parseRunsPayload(await request('/runs', { signal }));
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
      assertNotAborted(signal);
      const [taskPayload, questionPayload, runsInfo] = await Promise.all([
        request('/tasks', { signal }),
        request('/questions', { signal }),
        includeRuns ? loadRunsInfo(signal) : Promise.resolve<ParsedRunsPayload>({ meetings: [], usedRunsCount: 0 }),
      ]);
      const tasks = parseList<Task>(taskPayload, 'tasks', isTaskRecord);
      const questions = parseList<Question>(questionPayload, 'questions', isQuestionRecord);
      const meetings = mergeStandMeetings(runsInfo.meetings, tasks, questions);
      resetUnauthorized();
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
      assertNotAborted(signal);
      const { meetings } = await loadRunsInfo(signal);
      resetUnauthorized();
      return meetings;
    },
    async listTasks(signal?: AbortSignal): Promise<Task[]> {
      await ensureSession();
      assertNotAborted(signal);
      const tasks = parseList<Task>(await request('/tasks', { signal }), 'tasks', isTaskRecord);
      resetUnauthorized();
      return tasks;
    },
    async listQuestions(signal?: AbortSignal): Promise<Question[]> {
      await ensureSession();
      assertNotAborted(signal);
      const questions = parseList<Question>(await request('/questions', { signal }), 'questions', isQuestionRecord);
      resetUnauthorized();
      return questions;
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
      if (!isQuestionRecord(payload)) throw new Error('Некорректный ответ /api/questions.');
      resetUnauthorized();
      return payload;
    },
    async generateDigest(params: RequestFollowupDigestParams): Promise<FollowupDigest> {
      await ensureSession();
      assertNotAborted(params.signal);
      const payload = await request('/followup/digest', {
        signal: params.signal,
        body: { meetingId: params.meetingId, asOfDate: params.asOfDate, mode: params.mode },
      });
      const digest = parseFollowupDigest(payload);
      resetUnauthorized();
      return digest;
    },
    resetSession,
  };
}

/** Запрашивает дайджест у POST /api/followup/digest с общей логикой сессии и 401. */
export async function requestFollowupDigest(options: RequestFollowupDigestOptions): Promise<FollowupDigest> {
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
