import type { RefObject } from 'react';
import type { FollowupContext } from '../model/contextTypes';
import type { Question, QuestionStatus } from '../model/types';
import { EmptyText, SectionCard, SectionHead, SectionTitle } from '../styles/sections.styles';
import { ItemList } from '../styles/tasks.styles';
import { ClosedQuestionsDisclosure } from './ClosedQuestionsDisclosure';
import { OpenQuestionItem } from './OpenQuestionItem';

type QuestionsSectionProps = {
  openQuestions: readonly Question[];
  closedQuestions: readonly Question[];
  meetingTitles: ReadonlyMap<string, string>;
  focusedQuestionId: string | null;
  focusedQuestionRef: RefObject<HTMLLIElement>;
  answeringQuestionId: string | null;
  answerDraft: string;
  busyQuestionId: string | null;
  canUseAgenda: boolean;
  context?: FollowupContext;
  canToggleQuestion: (question: Question) => boolean;
  onStartAnswer: (questionId: string) => void;
  onAnswerDraftChange: (value: string) => void;
  onCancelAnswer: () => void;
  onChangeStatus: (question: Question, status: QuestionStatus, answer?: string) => void;
};

export function QuestionsSection({
  openQuestions,
  closedQuestions,
  meetingTitles,
  focusedQuestionId,
  focusedQuestionRef,
  answeringQuestionId,
  answerDraft,
  busyQuestionId,
  canUseAgenda,
  context,
  canToggleQuestion,
  onStartAnswer,
  onAnswerDraftChange,
  onCancelAnswer,
  onChangeStatus,
}: QuestionsSectionProps) {
  return (
    <SectionCard id="rf-questions" data-rf-anchor tabIndex={-1} aria-labelledby="rf-questions-title">
      <SectionHead>
        <SectionTitle id="rf-questions-title">Вопросы встреч</SectionTitle>
      </SectionHead>
      {openQuestions.length === 0 && (
        <EmptyText>Открытых вопросов в выбранной области нет.</EmptyText>
      )}
      <ItemList>
        {openQuestions.map((question) => (
          <OpenQuestionItem
            key={question.id}
            question={question}
            meetingLabel={question.meetingTitle || meetingTitles.get(question.meetingId) || question.meetingId}
            isFocused={focusedQuestionId === question.id}
            focusedQuestionRef={focusedQuestionRef}
            isAnswering={answeringQuestionId === question.id}
            answerDraft={answerDraft}
            isBusy={busyQuestionId === question.id}
            canToggle={canToggleQuestion(question)}
            canUseAgenda={canUseAgenda}
            context={context}
            onStartAnswer={() => onStartAnswer(question.id)}
            onAnswerDraftChange={onAnswerDraftChange}
            onCancelAnswer={onCancelAnswer}
            onChangeStatus={(status, answer) => onChangeStatus(question, status, answer)}
          />
        ))}
      </ItemList>
      <ClosedQuestionsDisclosure
        questions={closedQuestions}
        meetingTitles={meetingTitles}
        busyQuestionId={busyQuestionId}
        context={context}
        canToggleQuestion={canToggleQuestion}
        onReopen={(question) => onChangeStatus(question, 'open')}
      />
    </SectionCard>
  );
}
