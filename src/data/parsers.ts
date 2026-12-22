import type { MeetingSummary, Question, Task } from '../domain/types';
import type { ParsedRunsPayload } from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === 'string';
}

function isOptionalSource(value: unknown): boolean {
  return value === undefined
    || value === null
    || (isRecord(value) && typeof value.meetingId === 'string' && typeof value.segmentId === 'string');
}

export function isTaskRecord(item: unknown): item is Task {
  return isRecord(item)
    && ['id', 'meetingId', 'title', 'status'].every((field) => typeof item[field] === 'string')
    && ['assignee', 'assigneeUserId', 'dueDate', 'rejectionReason', 'assignmentState', 'runId', 'segmentId', 'meetingTitle'].every(
      (field) => isNullableString(item[field]),
    )
    && (item.archived === undefined || typeof item.archived === 'boolean')
    && (item.revision === undefined || typeof item.revision === 'number')
    && isOptionalSource(item.source);
}

export function isQuestionRecord(item: unknown): item is Question {
  return isRecord(item)
    && ['id', 'meetingId', 'text', 'status'].every((field) => typeof item[field] === 'string')
    && ['runId', 'segmentId', 'meetingTitle', 'answer', 'closedAt', 'closedBy'].every((field) =>
      isNullableString(item[field]),
    )
    && (item.revision === undefined || typeof item.revision === 'number')
    && isOptionalSource(item.source);
}

export function parseList<T>(
  payload: unknown,
  key: 'tasks' | 'questions',
  guard: (item: unknown) => item is T,
): T[] {
  if (!isRecord(payload) || !Array.isArray(payload[key])) {
    throw new Error(`Некорректный ответ /api/${key}.`);
  }
  const values = payload[key] as unknown[];
  if (!values.every(guard)) {
    throw new Error(`Некорректные записи /api/${key}.`);
  }
  return values;
}

export function parseRunsPayload(payload: unknown): ParsedRunsPayload {
  if (!isRecord(payload)) return { meetings: [], usedRunsCount: 0 };
  const meetings: MeetingSummary[] = [];
  if (Array.isArray(payload.meetings)) {
    for (const item of payload.meetings) {
      if (isRecord(item) && typeof item.id === 'string' && typeof item.title === 'string') {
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

export function mergeStandMeetings(
  runMeetings: readonly MeetingSummary[],
  tasks: readonly Task[],
  questions: readonly Question[],
): MeetingSummary[] {
  const meetingMap = new Map<string, string>();
  for (const meeting of runMeetings) meetingMap.set(meeting.id, meeting.title);
  for (const item of [...tasks, ...questions]) {
    if (!meetingMap.has(item.meetingId)) {
      meetingMap.set(item.meetingId, item.meetingTitle || item.meetingId);
    }
  }
  return Array.from(meetingMap, ([id, title]) => ({ id, title }))
    .sort((a, b) => a.id.localeCompare(b.id));
}
