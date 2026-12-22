import demoData from '../../fixtures/team_board_sample.json';
import type { Question, Task } from '../domain/types';

export const demoTasks = demoData.tasks as readonly Task[];
export const demoQuestions = demoData.questions as readonly Question[];
export const demoMeetings = demoData.meetings;
export const demoAsOfDate = demoData.asOfDate;
export const demoTimeZone = demoData.timeZone;
export const questionStorageKey = `replica:demo:${demoData.teamId}:followup:questions:v1`;

export function loadDemoQuestions(): Question[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(questionStorageKey) || '{}');
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return demoQuestions.map((question) => ({ ...question }));
    }
    const statuses = saved as Record<string, unknown>;
    return demoQuestions.map((question) => {
      const status = statuses[question.id];
      return {
        ...question,
        status: status === 'open' || status === 'closed' ? status : question.status,
      };
    });
  } catch {
    return demoQuestions.map((question) => ({ ...question }));
  }
}
