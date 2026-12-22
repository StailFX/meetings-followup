import { Button } from '@replica/ui';
import type { RefObject } from 'react';
import type { Question, QuestionStatus } from '../domain/types';
import { EmptyText, SectionCard, SectionHead, SectionTitle } from '../styles/layout.styles';
import { QuestionItem } from '../styles/questions.styles';
import { Badge, ItemFoot, ItemHeading, ItemList, ItemTitle, MetaText } from '../styles/tasks.styles';
import { ClosedQuestionsDisclosure } from './ClosedQuestionsDisclosure';
import { NavLink, SourceLink } from './NavigationLinks';
import { QuestionAnswerForm } from './QuestionAnswerForm';
import type { FollowupContext } from './types';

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
        {openQuestions.map((question) => {
          const isFocused = focusedQuestionId === question.id;
          const isAnswering = answeringQuestionId === question.id;
          return (
            <QuestionItem
              key={question.id}
              ref={isFocused ? focusedQuestionRef : undefined}
              data-focused={isFocused ? 'true' : undefined}
              $focused={isFocused}
            >
              <ItemHeading>
                <ItemTitle>{question.text}</ItemTitle>
                <Badge $tone="wait">Открыт</Badge>
              </ItemHeading>
              <MetaText>
                Встреча:{' '}
                {question.meetingTitle || meetingTitles.get(question.meetingId) || question.meetingId}
              </MetaText>
              {isAnswering && (
                <QuestionAnswerForm
                  value={answerDraft}
                  disabled={busyQuestionId === question.id}
                  onChange={onAnswerDraftChange}
                  onSubmit={() => onChangeStatus(question, 'closed', answerDraft)}
                  onCancel={onCancelAnswer}
                />
              )}
              <ItemFoot>
                {canToggleQuestion(question) && !isAnswering && (
                  <>
                    <Button
                      type="button"
                      className="rf-button"
                      disabled={busyQuestionId === question.id}
                      aria-label={`Закрыть вопрос: ${question.text}`}
                      onClick={() => onChangeStatus(question, 'closed')}
                    >
                      Закрыть
                    </Button>
                    <Button
                      type="button"
                      className="rf-button"
                      variant="ghost"
                      size="sm"
                      disabled={busyQuestionId === question.id}
                      onClick={() => onStartAnswer(question.id)}
                    >
                      С ответом
                    </Button>
                  </>
                )}
                <SourceLink record={question} context={context} />
                {canUseAgenda && context?.navigate && (
                  <NavLink path={`/agendas/new?questionId=${encodeURIComponent(question.id)}`} context={context}>
                    В повестку
                  </NavLink>
                )}
              </ItemFoot>
            </QuestionItem>
          );
        })}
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
