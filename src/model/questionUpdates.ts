import { createRequestId } from '@replica/ui/runtime';
import type { SetQuestionStatusCommand } from '../client/types';
import type { Question, QuestionStatus } from './types';

export function applyLocalQuestionStatus(
  questions: readonly Question[],
  questionId: string,
  status: QuestionStatus,
  trimmedAnswer?: string,
): Question[] {
  return questions.map((item) =>
    item.id === questionId
      ? {
          ...item,
          status,
          ...(status === 'closed' && trimmedAnswer
            ? { answer: trimmedAnswer }
            : status === 'open'
              ? { answer: undefined }
              : {}),
        }
      : item,
  );
}

export function buildQuestionStatusCommand(
  question: Question,
  status: QuestionStatus,
  trimmedAnswer?: string,
): SetQuestionStatusCommand {
  return {
    questionId: question.id,
    expectedRevision: question.revision ?? 1,
    requestId: createRequestId(),
    status,
    ...(status === 'closed' && trimmedAnswer ? { answer: trimmedAnswer } : {}),
  };
}
