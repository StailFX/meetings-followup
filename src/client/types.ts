import { SESSION_TOKEN_KEY, TRUSTED_API_ORIGIN } from '@replica/ui/runtime';
import type { MeetingSummary, Question, QuestionStatus, SourceRef, Task } from '../model/types';

// Общий пояс команды на пилоте. Не зависит от настроек компьютера пользователя.
export const TEAM_TIME_ZONE = 'Europe/Moscow';
export const DEFAULT_BROJS_API_BASE = `${TRUSTED_API_ORIGIN}/api`;
export const SESSION_STORAGE_KEY = SESSION_TOKEN_KEY;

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

export type ParsedRunsPayload = {
  meetings: MeetingSummary[];
  usedRunsCount: number;
};
